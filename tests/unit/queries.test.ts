import { beforeEach, describe, expect, it } from 'vitest';
import {
  addDelivery,
  advanceDelivery,
  deleteDelivery,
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
  overrides: Partial<{
    deliveryNo: string;
    expectedDate: string;
    packageQuantities: Record<number, number>;
  }> = {},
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

  it('advances a delivery through each scan and confirms with a photo', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const delivery = createDelivery(project.id, [packageRecord.id]);

    expect(() =>
      advanceDelivery(delivery.id, String(delivery.id)),
    ).toThrow(/Invalid/);
    expect(getDeliveryById(delivery.id)?.status).toBe('Pending');

    const atWarehouse = advanceDelivery(delivery.id, delivery.confirmationToken);
    expect(atWarehouse.status).toBe('At Warehouse');

    const outForDelivery = advanceDelivery(
      delivery.id,
      delivery.confirmationToken,
    );
    expect(outForDelivery.status).toBe('Out for Delivery');

    expect(() =>
      advanceDelivery(delivery.id, delivery.confirmationToken, 'not-an-image'),
    ).toThrow(/photo/);

    const confirmed = advanceDelivery(
      delivery.id,
      delivery.confirmationToken,
      'data:image/png;base64,abc',
    );

    expect(confirmed.status).toBe('Confirmed');
    expect(confirmed.confirmationPhoto).toBe('data:image/png;base64,abc');
    expect(confirmed.confirmedAt).toBeTruthy();

    expect(advanceDelivery(delivery.id, delivery.confirmationToken).status).toBe(
      'Confirmed',
    );
  });

  it('does not deduct stock when a delivery is created; stock moves on status change', () => {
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

    // No stock change on creation (Pending)
    expect(getStockOnHand(item.id)).toBe(100);
    expect(getStockTransactions({ packageId: packageRecord.id }).filter((t) => t.type === 'OUT')).toHaveLength(0);

    // At Warehouse -> IN
    advanceDelivery(delivery.id, delivery.confirmationToken);
    expect(getStockOnHand(item.id)).toBe(150);
    const atWarehouseIn = getStockTransactions({ packageId: packageRecord.id })
      .filter((t) => t.type === 'IN' && t.reference.includes(delivery.deliveryNo));
    expect(atWarehouseIn).toHaveLength(1);
    expect(atWarehouseIn[0]?.quantity).toBe(50);

    // Out for Delivery -> OUT
    advanceDelivery(delivery.id, delivery.confirmationToken);
    expect(getStockOnHand(item.id)).toBe(100);
    const outForDeliveryOut = getStockTransactions({ packageId: packageRecord.id })
      .filter((t) => t.type === 'OUT' && t.reference.includes(delivery.deliveryNo));
    expect(outForDeliveryOut).toHaveLength(1);
    expect(outForDeliveryOut[0]?.quantity).toBe(50);

    // Confirmed -> no change
    const confirmed = advanceDelivery(
      delivery.id,
      delivery.confirmationToken,
      'data:image/png;base64,abc',
    );
    expect(confirmed.status).toBe('Confirmed');
    expect(getStockOnHand(item.id)).toBe(100);
    expect(
      getStockTransactions({ packageId: packageRecord.id }).filter(
        (transaction) => transaction.type === 'OUT',
      ),
    ).toHaveLength(1);
  });

  it('uses per-package quantities when moving stock on status change', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id, { num: 201 });
    const item = createItem(packageRecord.id, { quantity: 50 });

    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 3,
      type: 'IN',
      reference: 'DR-1',
    });
    expect(getStockOnHand(item.id)).toBe(150);

    const delivery = createDelivery(project.id, [packageRecord.id], {
      packageQuantities: { [packageRecord.id]: 2 },
    });

    expect(delivery.packageQuantities?.[packageRecord.id]).toBe(2);
    // No stock change on creation
    expect(getStockOnHand(item.id)).toBe(150);

    // At Warehouse -> IN for 2 packages (100)
    advanceDelivery(delivery.id, delivery.confirmationToken);
    expect(getStockOnHand(item.id)).toBe(250);
    const atWarehouseIn = getStockTransactions({ packageId: packageRecord.id })
      .filter((t) => t.type === 'IN' && t.reference.includes(delivery.deliveryNo));
    expect(atWarehouseIn).toHaveLength(1);
    expect(atWarehouseIn[0]?.quantity).toBe(100);
    expect(atWarehouseIn[0]?.packageCount).toBe(2);

    // Out for Delivery -> OUT for 2 packages (100)
    advanceDelivery(delivery.id, delivery.confirmationToken);
    expect(getStockOnHand(item.id)).toBe(150);
    const outForDeliveryOut = getStockTransactions({ packageId: packageRecord.id })
      .filter((t) => t.type === 'OUT' && t.reference.includes(delivery.deliveryNo));
    expect(outForDeliveryOut).toHaveLength(1);
    expect(outForDeliveryOut[0]?.quantity).toBe(100);
    expect(outForDeliveryOut[0]?.packageCount).toBe(2);

    // Delete while at Out for Delivery -> no stock change (current contribution is 0)
    expect(deleteDelivery(delivery.id)).toBe(true);
    expect(getStockOnHand(item.id)).toBe(150);
  });

  it('validates stock availability when moving from At Warehouse to Out for Delivery', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id, { num: 201 });
    const item = createItem(packageRecord.id, { quantity: 50 });

    // Add 1 package worth of stock
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 1,
      type: 'IN',
      reference: 'DR-1',
    });
    expect(getStockOnHand(item.id)).toBe(50);

    // Create delivery with 2 packages
    const delivery = createDelivery(project.id, [packageRecord.id], {
      packageQuantities: { [packageRecord.id]: 2 },
    });
    expect(getStockOnHand(item.id)).toBe(50);

    // Move to At Warehouse -> IN (adds 2 packages = 100)
    advanceDelivery(delivery.id, delivery.confirmationToken);
    expect(getStockOnHand(item.id)).toBe(150);

    // Manually consume some stock (simulate another delivery going out)
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 1,
      type: 'OUT',
      reference: 'OTHER',
    });
    expect(getStockOnHand(item.id)).toBe(100);

    // Now try to move to Out for Delivery -> OUT (tries to remove 2 packages = 100)
    // But only 100 available, which is exactly enough... wait, 100/50 = 2 packages available, need 2. Should succeed.
    // Let me consume more stock.
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 1,
      type: 'OUT',
      reference: 'OTHER2',
    });
    expect(getStockOnHand(item.id)).toBe(50);

    // Now only 50 on hand = 1 package available, but need 2 for Out for Delivery
    expect(() =>
      advanceDelivery(delivery.id, delivery.confirmationToken),
    ).toThrow('Insufficient stock for Package #201. Need 2 packages, only 1 available.');

    expect(getStockOnHand(item.id)).toBe(50);
    expect(getDeliveries()).toHaveLength(1);
  });

  it('reports every short package when moving from At Warehouse to Out for Delivery', () => {
    const project = createProject();
    const packageOne = createPackage(project.id, { num: 1 });
    const packageTwo = createPackage(project.id, { num: 201 });
    const itemOne = createItem(packageOne.id, { quantity: 10 });
    const itemTwo = createItem(packageTwo.id, { quantity: 10 });

    // Add 1 package worth of stock for each
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageOne.id,
      packageCount: 1,
      type: 'IN',
      reference: 'DR-1',
    });
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageTwo.id,
      packageCount: 1,
      type: 'IN',
      reference: 'DR-1',
    });
    expect(getStockOnHand(itemOne.id)).toBe(10);
    expect(getStockOnHand(itemTwo.id)).toBe(10);

    // Creating delivery with 2 packages each should succeed (Pending = no stock check)
    const delivery = createDelivery(project.id, [packageOne.id, packageTwo.id], {
      packageQuantities: {
        [packageOne.id]: 2,
        [packageTwo.id]: 2,
      },
    });
    expect(getDeliveries()).toHaveLength(1);

    // Move to At Warehouse -> IN for both packages
    advanceDelivery(delivery.id, delivery.confirmationToken);
    expect(getStockOnHand(itemOne.id)).toBe(30); // 10 + 20
    expect(getStockOnHand(itemTwo.id)).toBe(30); // 10 + 20

    // Consume stock for packageOne (simulate another delivery)
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageOne.id,
      packageCount: 1,
      type: 'OUT',
      reference: 'OTHER',
    });
    expect(getStockOnHand(itemOne.id)).toBe(20); // Only 2 packages available now

    // Consume stock for packageTwo
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageTwo.id,
      packageCount: 1,
      type: 'OUT',
      reference: 'OTHER',
    });
    expect(getStockOnHand(itemTwo.id)).toBe(20); // Only 2 packages available now

    // Now try Out for Delivery - needs 2 packages each, but only 2 available each... wait, 20/10 = 2 packages. Need 2. Should succeed.
    // Let me consume one more each.
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageOne.id,
      packageCount: 1,
      type: 'OUT',
      reference: 'OTHER2',
    });
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageTwo.id,
      packageCount: 1,
      type: 'OUT',
      reference: 'OTHER2',
    });
    expect(getStockOnHand(itemOne.id)).toBe(10); // Only 1 package available
    expect(getStockOnHand(itemTwo.id)).toBe(10); // Only 1 package available

    // Now Out for Delivery should fail for both packages
    expect(() =>
      advanceDelivery(delivery.id, delivery.confirmationToken),
    ).toThrow(/Package #1 .*Package #201/);

    expect(getStockOnHand(itemOne.id)).toBe(10);
    expect(getStockOnHand(itemTwo.id)).toBe(10);
  });

  it('blocks moving a delivery from At Warehouse to Out for Delivery without enough stock', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const item = createItem(packageRecord.id, { quantity: 40 });

    // Creating delivery should succeed (Pending = no stock check)
    const delivery = createDelivery(project.id, [packageRecord.id]);
    expect(getDeliveries()).toHaveLength(1);
    expect(getStockOnHand(item.id)).toBe(0);

    // Move to At Warehouse -> IN (should succeed, adds stock)
    advanceDelivery(delivery.id, delivery.confirmationToken);
    expect(getStockOnHand(item.id)).toBe(40);

    // Consume the stock (simulate another delivery going out)
    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 1,
      type: 'OUT',
      reference: 'OTHER',
    });
    expect(getStockOnHand(item.id)).toBe(0);

    // Move to Out for Delivery -> OUT (should fail, no stock to remove)
    expect(() => advanceDelivery(delivery.id, delivery.confirmationToken)).toThrow(
      /Insufficient/,
    );

    expect(getDeliveries()).toHaveLength(1);
    expect(getStockOnHand(item.id)).toBe(0);
  });

  it('adjusts stock when a delivery status changes to/from At Warehouse', () => {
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
    expect(getStockOnHand(item.id)).toBe(60);

    // Pending -> Confirmed (no change)
    expect(updateDeliveryStatus(delivery.id, 'Confirmed')?.status).toBe('Confirmed');
    expect(getStockOnHand(item.id)).toBe(60);

    // Confirmed -> Out for Delivery (no change)
    expect(updateDeliveryStatus(delivery.id, 'Out for Delivery')?.status).toBe(
      'Out for Delivery',
    );
    expect(getStockOnHand(item.id)).toBe(60);

    // Out for Delivery -> At Warehouse (IN)
    expect(updateDeliveryStatus(delivery.id, 'At Warehouse')?.status).toBe(
      'At Warehouse',
    );
    expect(getStockOnHand(item.id)).toBe(90);

    // At Warehouse -> Out for Delivery (OUT)
    expect(updateDeliveryStatus(delivery.id, 'Out for Delivery')?.status).toBe(
      'Out for Delivery',
    );
    expect(getStockOnHand(item.id)).toBe(60);

    // Out for Delivery -> Pending (no change)
    expect(updateDeliveryStatus(delivery.id, 'Pending')?.status).toBe('Pending');
    expect(getStockOnHand(item.id)).toBe(60);
  });

  it('reverses current contribution when a delivery is deleted', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    const item = createItem(packageRecord.id, { quantity: 50 });

    addPackageStockTransactions({
      projectId: project.id,
      packageId: packageRecord.id,
      packageCount: 1,
      type: 'IN',
      reference: 'DR-1',
    });
    // Create delivery (Pending) - no stock change
    const delivery = createDelivery(project.id, [packageRecord.id]);
    expect(getStockOnHand(item.id)).toBe(50);

    // Delete while Pending - no stock change
    expect(deleteDelivery(delivery.id)).toBe(true);
    expect(getDeliveries()).toHaveLength(0);
    expect(getStockOnHand(item.id)).toBe(50);

    // Now test deleting while At Warehouse
    const delivery2 = createDelivery(project.id, [packageRecord.id]);
    // Move to At Warehouse - IN
    advanceDelivery(delivery2.id, delivery2.confirmationToken);
    expect(getStockOnHand(item.id)).toBe(100);

    // Delete while At Warehouse - OUT (reverse contribution)
    expect(deleteDelivery(delivery2.id)).toBe(true);
    expect(getStockOnHand(item.id)).toBe(50);

    // Test deleting while Out for Delivery - no stock change (contribution is 0)
    const delivery3 = createDelivery(project.id, [packageRecord.id]);
    advanceDelivery(delivery3.id, delivery3.confirmationToken); // At Warehouse
    advanceDelivery(delivery3.id, delivery3.confirmationToken); // Out for Delivery
    expect(getStockOnHand(item.id)).toBe(50);

    expect(deleteDelivery(delivery3.id)).toBe(true);
    expect(getStockOnHand(item.id)).toBe(50);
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
    addStockTransaction({
      projectId: project.id,
      packageId: packageRecord.id,
      itemId: item.id,
      type: 'IN',
      quantity: 5,
      reference: 'DR-1',
    });
    const delivery = createDelivery(project.id, [packageRecord.id]);
    advanceDelivery(delivery.id, delivery.confirmationToken);
    advanceDelivery(delivery.id, delivery.confirmationToken);
    advanceDelivery(
      delivery.id,
      delivery.confirmationToken,
      'data:image/png;base64,abc',
    );

    const summary = getProjectDeleteSummary(project.id);
    expect(summary).toEqual({
      packages: 1,
      items: 1,
      deliveries: 1,
      stockTransactions: 3,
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
