import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllData, getCollection, saveCollection } from '../../src/data/db';
import {
  ensureInitialData,
  INITIAL_DATA,
  INITIAL_DATA_KEY,
  restoreInitialData,
} from '../../src/data/seed';
import type {
  Delivery,
  Item,
  Package,
  Project,
  StockTransaction,
} from '../../src/types/entities';
import { installMemoryStorage } from './helpers';

const existingProject: Project = {
  id: 9,
  refNo: 'EXISTING-001',
  name: 'Existing Initial Project',
  agency: 'DepEd',
  contractAmount: 1000,
  abc: 900,
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  status: 'Pending',
  keystage: false,
};

describe('initial data baseline', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('seeds the demo dataset when the browser has no data', () => {
    ensureInitialData();

    expect(getCollection<Project>('projects')).toHaveLength(3);
    expect(getCollection('packages')).toHaveLength(7);
    expect(getCollection('items')).toHaveLength(13);
    expect(getCollection('deliveries')).toHaveLength(2);
    const demoDelivery = getCollection<Delivery>('deliveries').find(
      (delivery) => delivery.deliveryNo === 'DEL-03-002',
    );
    expect(demoDelivery?.packageIds).toEqual([6, 7]);
    expect(demoDelivery?.packageQuantities).toEqual({ 6: 1, 7: 2 });
    const stockTransactions = getCollection<StockTransaction>('stockTransactions');
    expect(stockTransactions).toHaveLength(4);
    expect(
      stockTransactions
        .filter((transaction) => transaction.packageId === 7)
        .map((transaction) => transaction.quantity)
        .sort((a, b) => a - b),
    ).toEqual([0, 0]);
    expect(localStorage.getItem(INITIAL_DATA_KEY)).not.toBeNull();

    clearAllData();
    restoreInitialData();

    expect(getCollection<Project>('projects')).toHaveLength(3);
  });

  it('captures existing data as the protected baseline instead of replacing it', () => {
    saveCollection('projects', [existingProject]);

    ensureInitialData();

    expect(getCollection<Project>('projects')).toEqual([existingProject]);

    clearAllData();
    restoreInitialData();

    expect(getCollection<Project>('projects')).toEqual([existingProject]);
    expect(getCollection('packages')).toEqual([]);
  });

  it('adds version 2 packages and items to an existing baseline without resetting it', () => {
    const legacyPackages = INITIAL_DATA.packages.filter((packageRecord) => packageRecord.id <= 3);
    const legacyItems = INITIAL_DATA.items.filter((item) => item.id <= 5);

    saveCollection('projects', INITIAL_DATA.projects);
    saveCollection('packages', legacyPackages);
    saveCollection('items', legacyItems);
    saveCollection('deliveries', INITIAL_DATA.deliveries);
    localStorage.setItem(
      INITIAL_DATA_KEY,
      JSON.stringify({
        projects: INITIAL_DATA.projects,
        packages: legacyPackages,
        items: legacyItems,
        deliveries: INITIAL_DATA.deliveries,
        stockTransactions: [],
      }),
    );

    ensureInitialData();

    const projects = getCollection<Project>('projects');
    const packages = getCollection<Package>('packages');
    const items = getCollection<Item>('items');
    const project2 = projects.find((project) => project.refNo === 'DPWH-2024-015');
    const project3 = projects.find((project) => project.refNo === 'DEP-2024-032');

    expect(
      packages
        .filter((packageRecord) => packageRecord.projectId === project2?.id)
        .map((packageRecord) => packageRecord.num),
    ).toEqual(expect.arrayContaining([200, 2, 202]));
    expect(
      packages
        .filter((packageRecord) => packageRecord.projectId === project3?.id)
        .map((packageRecord) => packageRecord.num),
    ).toEqual(expect.arrayContaining([1, 201]));
    expect(items.filter((item) => item.projectId === project2?.id)).toHaveLength(6);
    expect(items.filter((item) => item.projectId === project3?.id)).toHaveLength(4);

    ensureInitialData();
    expect(getCollection('packages')).toHaveLength(7);
    expect(getCollection('items')).toHaveLength(13);

    clearAllData();
    restoreInitialData();

    expect(getCollection('packages')).toHaveLength(7);
    expect(getCollection('items')).toHaveLength(13);
  });

  it('migrates version 2 seeded deliveries to Project 3 without wiping existing data', () => {
    const legacyDeliveries: Delivery[] = [
      {
        id: 1,
        projectId: 1,
        deliveryNo: 'DEL-01-001',
        expectedDate: '2024-03-15',
        status: 'Out for Delivery',
        packageIds: [1, 2],
        qrCode: 'http://localhost/#/confirm?deliveryId=1&token=seed-token-1',
        confirmationToken: 'seed-token-1',
      },
      {
        id: 2,
        projectId: 2,
        deliveryNo: 'DEL-02-001',
        expectedDate: '2024-04-01',
        status: 'Pending',
        packageIds: [3],
        qrCode: 'http://localhost/#/confirm?deliveryId=2&token=seed-token-2',
        confirmationToken: 'seed-token-2',
      },
    ];

    saveCollection('projects', INITIAL_DATA.projects);
    saveCollection('packages', INITIAL_DATA.packages);
    saveCollection('items', INITIAL_DATA.items);
    saveCollection('deliveries', legacyDeliveries);
    localStorage.setItem(
      INITIAL_DATA_KEY,
      JSON.stringify({
        projects: INITIAL_DATA.projects,
        packages: INITIAL_DATA.packages,
        items: INITIAL_DATA.items,
        deliveries: legacyDeliveries,
        stockTransactions: [],
      }),
    );
    localStorage.setItem('pgd:seed:v1:version', '2');

    ensureInitialData();

    const migrated = getCollection<Delivery>('deliveries');
    expect(migrated).toEqual([
      expect.objectContaining({
        id: 1,
        projectId: 3,
        deliveryNo: 'DEL-03-001',
        packageIds: [6],
      }),
      expect.objectContaining({
        id: 2,
        projectId: 3,
        deliveryNo: 'DEL-03-002',
        packageIds: [6, 7],
      }),
    ]);

    clearAllData();
    restoreInitialData();

    expect(getCollection<Delivery>('deliveries').every((d) => d.projectId === 3)).toBe(true);
  });

  it('migrates version 3 package numbers so DEL-03-002 package is 201 and Project 2 package 4 is 2', () => {
    const v3Packages = INITIAL_DATA.packages.map((pkg) => {
      if (pkg.id === 4) return { ...pkg, num: 201 };
      if (pkg.id === 7) return { ...pkg, num: 2 };
      return { ...pkg };
    });

    saveCollection('projects', INITIAL_DATA.projects);
    saveCollection('packages', v3Packages);
    saveCollection('items', INITIAL_DATA.items);
    saveCollection('deliveries', INITIAL_DATA.deliveries);
    localStorage.setItem(
      INITIAL_DATA_KEY,
      JSON.stringify({
        projects: INITIAL_DATA.projects,
        packages: v3Packages,
        items: INITIAL_DATA.items,
        deliveries: INITIAL_DATA.deliveries,
        stockTransactions: [],
      }),
    );
    localStorage.setItem('pgd:seed:v1:version', '3');

    ensureInitialData();

    const packages = getCollection<Package>('packages');
    expect(packages.find((pkg) => pkg.id === 4)?.num).toBe(2);
    expect(packages.find((pkg) => pkg.id === 7)?.num).toBe(201);

    clearAllData();
    restoreInitialData();

    const restored = getCollection<Package>('packages');
    expect(restored.find((pkg) => pkg.id === 4)?.num).toBe(2);
    expect(restored.find((pkg) => pkg.id === 7)?.num).toBe(201);
  });

  it('adds package #1 and demo stock to DEL-03-002', () => {
    const v5Deliveries = INITIAL_DATA.deliveries.map((delivery) =>
      delivery.deliveryNo === 'DEL-03-002'
        ? { ...delivery, packageIds: [7] }
        : delivery,
    );

    saveCollection('projects', INITIAL_DATA.projects);
    saveCollection('packages', INITIAL_DATA.packages);
    saveCollection('items', INITIAL_DATA.items);
    saveCollection('deliveries', v5Deliveries);
    saveCollection('stockTransactions', []);
    localStorage.setItem(
      INITIAL_DATA_KEY,
      JSON.stringify({
        projects: INITIAL_DATA.projects,
        packages: INITIAL_DATA.packages,
        items: INITIAL_DATA.items,
        deliveries: v5Deliveries,
        stockTransactions: [],
      }),
    );
    localStorage.setItem('pgd:seed:v1:version', '5');

    ensureInitialData();

    const delivery = getCollection<Delivery>('deliveries').find(
      (record) => record.deliveryNo === 'DEL-03-002',
    );
    expect(delivery?.packageIds).toEqual([6, 7]);
    expect(getCollection('stockTransactions')).toHaveLength(4);

    ensureInitialData();
    expect(getCollection('stockTransactions')).toHaveLength(4);
  });

  it('migrates existing data captured without a baseline', () => {
    const oldDeliveries = INITIAL_DATA.deliveries.map((delivery) =>
      delivery.deliveryNo === 'DEL-03-002'
        ? { ...delivery, packageIds: [7] }
        : delivery,
    );

    saveCollection('projects', INITIAL_DATA.projects);
    saveCollection('packages', INITIAL_DATA.packages);
    saveCollection('items', INITIAL_DATA.items);
    saveCollection('deliveries', oldDeliveries);
    saveCollection('stockTransactions', []);
    localStorage.setItem('pgd:seed:v1:version', '6');

    ensureInitialData();

    expect(localStorage.getItem(INITIAL_DATA_KEY)).not.toBeNull();
    const delivery = getCollection<Delivery>('deliveries').find(
      (record) => record.deliveryNo === 'DEL-03-002',
    );
    expect(delivery?.packageIds).toEqual([6, 7]);
    expect(getCollection('stockTransactions')).toHaveLength(4);
  });

  it('backfills package quantities for existing deliveries', () => {
    const legacyDeliveries = INITIAL_DATA.deliveries.map((delivery) =>
      delivery.deliveryNo === 'DEL-03-001'
        ? { ...delivery, packageQuantities: { 6: 3 } }
        : { ...delivery, packageQuantities: undefined },
    );

    saveCollection('projects', INITIAL_DATA.projects);
    saveCollection('packages', INITIAL_DATA.packages);
    saveCollection('items', INITIAL_DATA.items);
    saveCollection('deliveries', legacyDeliveries);
    saveCollection('stockTransactions', []);
    localStorage.setItem(
      INITIAL_DATA_KEY,
      JSON.stringify({
        projects: INITIAL_DATA.projects,
        packages: INITIAL_DATA.packages,
        items: INITIAL_DATA.items,
        deliveries: legacyDeliveries,
        stockTransactions: [],
      }),
    );
    localStorage.setItem('pgd:seed:v1:version', '7');

    ensureInitialData();

    const deliveries = getCollection<Delivery>('deliveries');
    expect(
      deliveries.find((delivery) => delivery.deliveryNo === 'DEL-03-001')
        ?.packageQuantities,
    ).toEqual({ 6: 3 });
    expect(
      deliveries.find((delivery) => delivery.deliveryNo === 'DEL-03-002')
        ?.packageQuantities,
    ).toEqual({ 6: 1, 7: 2 });
  });

  it('sets DEL-03-002 package #201 on-hand to zero', () => {
    const oldDeliveries = INITIAL_DATA.deliveries.map((delivery) =>
      delivery.deliveryNo === 'DEL-03-002'
        ? { ...delivery, packageQuantities: { 6: 1, 7: 1 } }
        : delivery,
    );
    const oldStock = INITIAL_DATA.stockTransactions.map((transaction) =>
      transaction.packageId === 7
        ? { ...transaction, quantity: 200 }
        : transaction,
    );
    const baseline = {
      projects: INITIAL_DATA.projects,
      packages: INITIAL_DATA.packages,
      items: INITIAL_DATA.items,
      deliveries: oldDeliveries,
      stockTransactions: oldStock,
    };

    saveCollection('projects', baseline.projects);
    saveCollection('packages', baseline.packages);
    saveCollection('items', baseline.items);
    saveCollection('deliveries', baseline.deliveries);
    saveCollection('stockTransactions', baseline.stockTransactions);
    localStorage.setItem(INITIAL_DATA_KEY, JSON.stringify(baseline));
    localStorage.setItem('pgd:seed:v1:version', '9');

    ensureInitialData();

    const delivery = getCollection<Delivery>('deliveries').find(
      (record) => record.deliveryNo === 'DEL-03-002',
    );
    expect(delivery?.packageQuantities).toEqual({ 6: 1, 7: 1 });

    const stockTransactions = getCollection<StockTransaction>('stockTransactions');
    expect(
      stockTransactions
        .filter((transaction) => transaction.packageId === 7)
        .map((transaction) => transaction.quantity)
        .sort((a, b) => a - b),
    ).toEqual([0, 0]);
    expect(
      stockTransactions
        .filter((transaction) => transaction.packageId === 6)
        .map((transaction) => transaction.quantity)
        .sort((a, b) => a - b),
    ).toEqual([50, 100]);
  });

  it('migrates legacy delivery statuses to the scan stages', () => {
    const legacyDeliveries = INITIAL_DATA.deliveries.map((delivery, index) => ({
      ...delivery,
      status: index === 0 ? 'In Transit' : 'Delivered',
    })) as unknown as Delivery[];

    saveCollection('projects', INITIAL_DATA.projects);
    saveCollection('packages', INITIAL_DATA.packages);
    saveCollection('items', INITIAL_DATA.items);
    saveCollection('deliveries', legacyDeliveries);
    localStorage.setItem(
      INITIAL_DATA_KEY,
      JSON.stringify({
        projects: INITIAL_DATA.projects,
        packages: INITIAL_DATA.packages,
        items: INITIAL_DATA.items,
        deliveries: legacyDeliveries,
        stockTransactions: [],
      }),
    );
    localStorage.setItem('pgd:seed:v1:version', '4');

    ensureInitialData();

    expect(
      getCollection<Delivery>('deliveries').map((delivery) => delivery.status),
    ).toEqual(['At Warehouse', 'Out for Delivery']);

    clearAllData();
    restoreInitialData();

    expect(
      getCollection<Delivery>('deliveries').map((delivery) => delivery.status),
    ).toEqual(['At Warehouse', 'Out for Delivery']);
  });
});
