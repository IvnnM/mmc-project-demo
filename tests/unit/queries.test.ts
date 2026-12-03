import { beforeEach, describe, expect, it } from 'vitest';
import {
  addDelivery,
  confirmDelivery,
  getDeliveries,
  getDeliveryById,
  updateDeliveryStatus,
} from '../../src/data/queries/deliveries';
import { addItem, getItemById, getItems } from '../../src/data/queries/items';
import {
  addPackage,
  deletePackage,
  getPackageById,
  getPackages,
  getPackagesByNumber,
} from '../../src/data/queries/packages';
import {
  addProject,
  deleteProject,
  getProjectDeleteSummary,
  getProjects,
  updateProject,
} from '../../src/data/queries/projects';
import {
  addPackageStockTransactions,
  addStockTransaction,
  getStockOnHand,
  getStockTransactions,
} from '../../src/data/queries/stockTransactions';
import type { Project } from '../../src/types/entities';
import { installMemoryStorage } from './helpers';

function createProject(
  overrides: Partial<Omit<Project, 'id' | 'createdAt'>> = {},
): Project {
  return addProject({
    refNo: 'REF-001',
    name: 'Test Project',
    agency: 'Test Agency',
    contractAmount: 1_000_000,
    abc: 900_000,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'Ongoing',
    keystage: false,
    ...overrides,
  });
}

function createPackage(
  projectId: number,
  overrides: Partial<{ num: number; width: number; height: number; length: number }> = {},
) {
  return addPackage({
    projectId,
    num: 1,
    width: 10,
    height: 10,
    length: 10,
    ...overrides,
  });
}

function createItem(
  packageId: number,
  overrides: Partial<{
    name: string;
    unit: string;
    quantity: number;
    unitCost: number;
  }> = {},
) {
  return addItem({
    packageId,
    name: 'Cement',
    unit: 'bags',
    quantity: 100,
    unitCost: 250,
    ...overrides,
  });
}

function createDelivery(
  projectId: number,
  packageIds: number[],
  overrides: Partial<{ deliveryNo: string; expectedDate: string }> = {},
) {
  return addDelivery({
    projectId,
    packageIds,
    deliveryNo: 'DEL-001',
    expectedDate: '2026-12-01',
    ...overrides,
  });
}

describe('data queries', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('updates projects and filters by status, agency, year, and search text', () => {
    const roadProject = createProject({
      refNo: 'REF-ROAD',
      name: 'Road Improvement',
      agency: 'DPWH',
      status: 'Ongoing',
      startDate: '2026-02-01',
    });
    createProject({
      refNo: 'REF-SCHOOL',
      name: 'School Building',
      agency: 'DepEd',
      status: 'Completed',
      startDate: '2025-06-01',
    });

    const updated = updateProject(roadProject.id, {
      name: 'Road Rehabilitation',
      status: 'Delivered',
    });

    expect(updated?.name).toBe('Road Rehabilitation');
    expect(getProjects({ status: 'Delivered' })).toHaveLength(1);
    expect(getProjects({ status: 'Completed' })[0]?.refNo).toBe('REF-SCHOOL');
    expect(getProjects({ agency: 'DPWH' })).toHaveLength(1);
    expect(getProjects({ year: '2025' })).toHaveLength(1);
    expect(getProjects({ search: 'rehabilitation' })).toHaveLength(1);
  });

  it('creates packages with QR payloads and derives item project ownership', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const numberedPackage = createPackage(project.id, { num: 201 });
    const item = createItem(packageRecord.id);

    expect(packageRecord.qrCode).toBe('PKG-1');
    expect(getPackageById(packageRecord.id)?.qrCode).toBe('PKG-1');
    expect(getPackagesByNumber(1)).toEqual([packageRecord]);
    expect(getPackagesByNumber(201)).toEqual([numberedPackage]);
    expect(item.projectId).toBe(project.id);
    expect(item.packageId).toBe(packageRecord.id);
    expect(getItems({ projectId: project.id })).toHaveLength(1);
  });

  it('rejects packages for missing projects and items without a name', () => {
    expect(() =>
      addPackage({ projectId: 999, num: 1, width: 1, height: 1, length: 1 }),
    ).toThrow(/Project not found/);

    const project = createProject();
    const packageRecord = createPackage(project.id);

    expect(() =>
      addItem({
        packageId: packageRecord.id,
        name: '   ',
        unit: 'bags',
        quantity: 1,
        unitCost: 1,
      }),
    ).toThrow(/name is required/i);
  });

  it('validates delivery package ownership and creates a 128-bit token', () => {
    const firstProject = createProject({ refNo: 'REF-1' });
    const secondProject = createProject({ refNo: 'REF-2' });
    const firstPackage = createPackage(firstProject.id);
    const secondPackage = createPackage(secondProject.id, { num: 2 });

    expect(() => createDelivery(firstProject.id, [secondPackage.id])).toThrow(/belong/);

    const delivery = createDelivery(firstProject.id, [firstPackage.id]);

    expect(delivery.confirmationToken).toHaveLength(22);
    expect(delivery.qrCode).toContain('#/confirm?deliveryId=');
    expect(getDeliveries({ projectId: firstProject.id })).toHaveLength(1);
  });

  it('confirms a delivery only with the exact token and a photo', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const delivery = createDelivery(project.id, [packageRecord.id]);

    expect(() =>
      confirmDelivery(delivery.id, String(delivery.id), 'data:image/png;base64,abc'),
    ).toThrow(/Invalid/);
    expect(getDeliveryById(delivery.id)?.status).toBe('Pending');

    expect(() =>
      confirmDelivery(delivery.id, delivery.confirmationToken, 'not-an-image'),
    ).toThrow(/photo/);

    const confirmed = confirmDelivery(
      delivery.id,
      delivery.confirmationToken,
      'data:image/png;base64,abc',
    );

    expect(confirmed.status).toBe('Confirmed');
    expect(confirmed.confirmationPhoto).toBe('data:image/png;base64,abc');
    expect(confirmed.confirmedAt).toBeTruthy();
  });

  it('deducts package quantities from on-hand stock when a delivery is confirmed', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const item = createItem(packageRecord.id, { quantity: 50 });

    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 2,
      type: 'IN',
      reference: 'DR-1',
    });
    expect(getStockOnHand(item.id)).toBe(100);

    const delivery = createDelivery(project.id, [packageRecord.id]);
    const confirmed = confirmDelivery(
      delivery.id,
      delivery.confirmationToken,
      'data:image/png;base64,abc',
    );

    expect(confirmed.status).toBe('Confirmed');
    expect(getStockOnHand(item.id)).toBe(50);

    const stockOut = getStockTransactions({
      packageId: packageRecord.id,
      itemId: item.id,
    }).filter((transaction) => transaction.type === 'OUT');
    expect(stockOut).toHaveLength(1);
    expect(stockOut[0]?.quantity).toBe(50);
    expect(stockOut[0]?.packageCount).toBe(1);
    expect(stockOut[0]?.reference).toContain(delivery.deliveryNo);

    confirmDelivery(
      delivery.id,
      delivery.confirmationToken,
      'data:image/png;base64,abc',
    );
    expect(getStockOnHand(item.id)).toBe(50);
    expect(
      getStockTransactions({ packageId: packageRecord.id }).filter(
        (transaction) => transaction.type === 'OUT',
      ),
    ).toHaveLength(1);
  });

  it('blocks delivery confirmation without enough package stock', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const item = createItem(packageRecord.id, { quantity: 40 });
    const delivery = createDelivery(project.id, [packageRecord.id]);

    expect(() =>
      confirmDelivery(
        delivery.id,
        delivery.confirmationToken,
        'data:image/png;base64,abc',
      ),
    ).toThrow(/Insufficient/);

    expect(getDeliveryById(delivery.id)?.status).toBe('Pending');
    expect(getDeliveryById(delivery.id)?.confirmationPhoto).toBeUndefined();
    expect(getStockOnHand(item.id)).toBe(0);
    expect(getStockTransactions({ packageId: packageRecord.id })).toHaveLength(0);
  });

  it('adjusts stock when a delivery is confirmed or reopened through status updates', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const item = createItem(packageRecord.id, { quantity: 30 });

    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 2,
      type: 'IN',
      reference: 'DR-2',
    });
    const delivery = createDelivery(project.id, [packageRecord.id]);

    expect(updateDeliveryStatus(delivery.id, 'Confirmed')?.status).toBe('Confirmed');
    expect(getStockOnHand(item.id)).toBe(30);

    expect(updateDeliveryStatus(delivery.id, 'Delivered')?.status).toBe('Delivered');
    expect(getStockOnHand(item.id)).toBe(60);

    expect(updateDeliveryStatus(delivery.id, 'Confirmed')?.status).toBe('Confirmed');
    expect(getStockOnHand(item.id)).toBe(30);
  });

  it('tracks on-hand stock from transactions without changing package quantities', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const item = createItem(packageRecord.id);

    expect(getStockOnHand(item.id)).toBe(0);

    const stockIn = addStockTransaction({
      projectId: project.id,
      packageId: packageRecord.id,
      itemId: item.id,
      type: 'IN',
      quantity: 25,
      reference: 'DR-1',
    });
    expect(stockIn.type).toBe('IN');
    expect(getStockOnHand(item.id)).toBe(25);
    expect(getItemById(item.id)?.quantity).toBe(100);

    addStockTransaction({
      projectId: project.id,
      packageId: packageRecord.id,
      itemId: item.id,
      type: 'OUT',
      quantity: 5,
      reference: 'REQ-1',
    });
    expect(getStockOnHand(item.id)).toBe(20);

    expect(() =>
      addStockTransaction({
        projectId: project.id,
        packageId: packageRecord.id,
        itemId: item.id,
        type: 'OUT',
        quantity: 9_999,
        reference: '',
      }),
    ).toThrow(/Insufficient/);

    expect(getStockOnHand(item.id)).toBe(20);
    expect(getStockTransactions({ itemId: item.id })).toHaveLength(2);
  });

  it('moves all package items by package quantity multiplied by package count', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const notebook = createItem(packageRecord.id, {
      name: 'Notebook',
      unit: 'pcs',
      quantity: 50,
      unitCost: 50,
    });
    const pen = createItem(packageRecord.id, {
      name: 'Pen',
      unit: 'pcs',
      quantity: 20,
      unitCost: 10,
    });

    const stockIn = addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 2,
      type: 'IN',
      reference: 'DR-2',
    });

    expect(stockIn).toHaveLength(2);
    expect(stockIn.every((transaction) => transaction.packageCount === 2)).toBe(true);
    expect(stockIn.map((transaction) => transaction.quantity).sort((a, b) => a - b)).toEqual([
      40, 100,
    ]);
    expect(getStockOnHand(notebook.id)).toBe(100);
    expect(getStockOnHand(pen.id)).toBe(40);
    expect(getItemById(notebook.id)?.quantity).toBe(50);
    expect(getItemById(pen.id)?.quantity).toBe(20);

    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 1,
      type: 'OUT',
      reference: 'REQ-2',
    });

    expect(getStockOnHand(notebook.id)).toBe(50);
    expect(getStockOnHand(pen.id)).toBe(20);

    expect(() =>
      addPackageStockTransactions({
        projectId: project.id,
        packageId: packageRecord.id,
        packageCount: 2,
        type: 'OUT',
        reference: 'REQ-3',
      }),
    ).toThrow(/Insufficient/);

    expect(getStockOnHand(notebook.id)).toBe(50);
    expect(getStockOnHand(pen.id)).toBe(20);
    expect(getStockTransactions({ packageId: packageRecord.id })).toHaveLength(4);
  });

  it('rejects stock transactions with inconsistent references', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const item = createItem(packageRecord.id);

    expect(() =>
      addStockTransaction({
        projectId: project.id + 1,
        packageId: packageRecord.id,
        itemId: item.id,
        type: 'IN',
        quantity: 1,
        reference: '',
      }),
    ).toThrow(/inconsistent/);
  });

  it('blocks deleting a package that belongs to a delivery', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    createDelivery(project.id, [packageRecord.id]);

    expect(() => deletePackage(packageRecord.id)).toThrow(/part of a delivery/);
    expect(getPackageById(packageRecord.id)).toBeDefined();
  });

  it('removes items and stock history when deleting an unused package', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const item = createItem(packageRecord.id);
    addStockTransaction({
      projectId: project.id,
      packageId: packageRecord.id,
      itemId: item.id,
      type: 'IN',
      quantity: 5,
      reference: 'DR-1',
    });

    expect(deletePackage(packageRecord.id)).toBe(true);
    expect(getItems()).toHaveLength(0);
    expect(getStockTransactions()).toHaveLength(0);
  });

  it('cascades project deletion through packages, items, deliveries, photos, and stock history', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const item = createItem(packageRecord.id, { quantity: 5 });
    const delivery = createDelivery(project.id, [packageRecord.id]);
    addStockTransaction({
      projectId: project.id,
      packageId: packageRecord.id,
      itemId: item.id,
      type: 'IN',
      quantity: 5,
      reference: 'DR-1',
    });
    confirmDelivery(
      delivery.id,
      delivery.confirmationToken,
      'data:image/png;base64,abc',
    );

    const summary = getProjectDeleteSummary(project.id);
    expect(summary).toEqual({
      packages: 1,
      items: 1,
      deliveries: 1,
      stockTransactions: 2,
      confirmationPhotos: 1,
    });

    const result = deleteProject(project.id);
    expect(result?.deletedProject.id).toBe(project.id);

    expect(getProjects()).toHaveLength(0);
    expect(getPackages()).toHaveLength(0);
    expect(getItems()).toHaveLength(0);
    expect(getDeliveries()).toHaveLength(0);
    expect(getStockTransactions()).toHaveLength(0);
  });
});
