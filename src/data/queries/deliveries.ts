import type { Delivery, DeliveryStatus, StockType } from '../../types/entities';
import { buildConfirmationUrl, generateConfirmationToken } from '../../utils/qr';
import { getCollection, nextId, runTransaction, saveCollection } from '../db';
import { normalizeDelivery } from '../normalize';
import { getItems } from './items';
import { getPackageById } from './packages';
import { getProjectById } from './projects';
import { addPackageStockTransactions } from './stockTransactions';

function readDeliveries(): Delivery[] {
  return getCollection<Delivery>('deliveries').map((delivery) => normalizeDelivery(delivery));
}

export interface DeliveryInput {
  projectId: number;
  deliveryNo: string;
  expectedDate: string;
  status?: DeliveryStatus;
  packageIds: number[];
}

function validatePackageOwnership(projectId: number, packageIds: number[]): number[] {
  const uniquePackageIds = [...new Set(packageIds)];
  if (uniquePackageIds.length === 0) {
    throw new Error('A delivery must include at least one package.');
  }

  for (const packageId of uniquePackageIds) {
    const packageRecord = getPackageById(packageId);
    if (!packageRecord) {
      throw new Error(`Package ${packageId} was not found.`);
    }
    if (packageRecord.projectId !== projectId) {
      throw new Error('Every package in a delivery must belong to the delivery project.');
    }
  }

  return uniquePackageIds;
}

/**
 * A confirmed delivery leaves the project inventory, so every package item is
 * deducted from on-hand stock. Reopening a confirmed delivery reverses it.
 */
function applyDeliveryStockMovement(delivery: Delivery, type: StockType): void {
  for (const packageId of delivery.packageIds ?? []) {
    const hasMovableItems = getItems({ packageId }).some((item) => item.quantity > 0);
    if (!hasMovableItems) continue;

    addPackageStockTransactions({
      projectId: delivery.projectId,
      packageId,
      packageCount: 1,
      type,
      reference: `Delivery ${delivery.deliveryNo}`,
    });
  }
}

export function getDeliveries(
  filters: { projectId?: number; status?: DeliveryStatus } = {},
): Delivery[] {
  let deliveries = readDeliveries();
  if (filters.projectId) {
    deliveries = deliveries.filter((delivery) => delivery.projectId === filters.projectId);
  }
  if (filters.status) {
    deliveries = deliveries.filter((delivery) => delivery.status === filters.status);
  }
  return deliveries.sort((a, b) => b.id - a.id);
}

export function getDeliveryById(id: number): Delivery | undefined {
  return readDeliveries().find((delivery) => delivery.id === id);
}

export function addDelivery(input: DeliveryInput): Delivery {
  if (!getProjectById(input.projectId)) {
    throw new Error('Project not found.');
  }
  const packageIds = validatePackageOwnership(input.projectId, input.packageIds);
  const deliveryNo = input.deliveryNo.trim();
  if (!deliveryNo) throw new Error('Delivery number is required.');
  if (!input.expectedDate) throw new Error('Expected date is required.');

  return runTransaction(() => {
    const deliveries = readDeliveries();
    const id = nextId(deliveries);
    const confirmationToken = generateConfirmationToken();
    const delivery: Delivery = {
      id,
      projectId: input.projectId,
      deliveryNo,
      expectedDate: input.expectedDate,
      status: input.status ?? 'Pending',
      packageIds,
      qrCode: buildConfirmationUrl(id, confirmationToken),
      confirmationToken,
    };

    if (delivery.status === 'Confirmed') {
      applyDeliveryStockMovement(delivery, 'OUT');
      delivery.stockPostedAt = new Date().toISOString();
    }

    saveCollection('deliveries', [...deliveries, delivery]);
    return delivery;
  });
}

export function updateDelivery(
  id: number,
  updates: Partial<Omit<Delivery, 'id' | 'qrCode' | 'confirmationToken'>>,
): Delivery | undefined {
  return runTransaction(() => {
    const deliveries = readDeliveries();
    const index = deliveries.findIndex((delivery) => delivery.id === id);
    const existing = deliveries[index];
    if (!existing) return undefined;

    const projectId = updates.projectId ?? existing.projectId;
    if (!getProjectById(projectId)) throw new Error('Project not found.');

    const packageIds = validatePackageOwnership(
      projectId,
      updates.packageIds ?? existing.packageIds,
    );
    const deliveryNo = updates.deliveryNo?.trim() ?? existing.deliveryNo;
    if (!deliveryNo) throw new Error('Delivery number is required.');
    const expectedDate = updates.expectedDate ?? existing.expectedDate;
    if (!expectedDate) throw new Error('Expected date is required.');
    const status = updates.status ?? existing.status;
    const confirmedAt =
      status === 'Confirmed'
        ? updates.confirmedAt ?? existing.confirmedAt ?? new Date().toISOString()
        : updates.confirmedAt ?? existing.confirmedAt;

    const updated: Delivery = {
      ...existing,
      ...updates,
      id: existing.id,
      projectId,
      deliveryNo,
      expectedDate,
      status,
      packageIds,
      confirmedAt,
      qrCode: existing.qrCode,
      confirmationToken: existing.confirmationToken,
    };

    const packagesChanged =
      [...existing.packageIds].sort((a, b) => a - b).join(',') !==
      [...updated.packageIds].sort((a, b) => a - b).join(',');
    let stockPostedAt = existing.stockPostedAt;
    if (existing.status === 'Confirmed' && existing.stockPostedAt) {
      if (updated.status !== 'Confirmed') {
        applyDeliveryStockMovement(existing, 'IN');
        stockPostedAt = undefined;
      } else if (packagesChanged) {
        applyDeliveryStockMovement(existing, 'IN');
        applyDeliveryStockMovement(updated, 'OUT');
        stockPostedAt = new Date().toISOString();
      }
    } else if (updated.status === 'Confirmed') {
      applyDeliveryStockMovement(updated, 'OUT');
      stockPostedAt = new Date().toISOString();
    } else {
      stockPostedAt = undefined;
    }
    updated.stockPostedAt = stockPostedAt;

    deliveries[index] = updated;
    saveCollection('deliveries', deliveries);
    return updated;
  });
}

export function updateDeliveryStatus(
  id: number,
  status: DeliveryStatus,
): Delivery | undefined {
  return runTransaction(() => {
    const deliveries = readDeliveries();
    const index = deliveries.findIndex((delivery) => delivery.id === id);
    const existing = deliveries[index];
    if (!existing) return undefined;

    let stockPostedAt = existing.stockPostedAt;
    if (status === 'Confirmed') {
      if (existing.status !== 'Confirmed' || !existing.stockPostedAt) {
        applyDeliveryStockMovement(existing, 'OUT');
        stockPostedAt = new Date().toISOString();
      }
    } else {
      if (existing.status === 'Confirmed' && existing.stockPostedAt) {
        applyDeliveryStockMovement(existing, 'IN');
      }
      stockPostedAt = undefined;
    }

    const updated: Delivery = {
      ...existing,
      status,
      stockPostedAt,
      confirmedAt:
        status === 'Confirmed'
          ? existing.confirmedAt ?? new Date().toISOString()
          : existing.confirmedAt,
    };

    deliveries[index] = updated;
    saveCollection('deliveries', deliveries);
    return updated;
  });
}

export function confirmDelivery(id: number, token: string, photo: string): Delivery {
  if (!photo.startsWith('data:image/')) {
    throw new Error('A confirmation photo is required.');
  }

  return runTransaction(() => {
    const deliveries = readDeliveries();
    const index = deliveries.findIndex((delivery) => delivery.id === id);
    const delivery = deliveries[index];
    if (!delivery) throw new Error('Delivery not found.');
    if (!delivery.confirmationToken || delivery.confirmationToken !== token) {
      throw new Error('Invalid or missing confirmation link.');
    }
    if (delivery.status === 'Confirmed' && delivery.stockPostedAt) return delivery;

    applyDeliveryStockMovement(delivery, 'OUT');

    const updated: Delivery = {
      ...delivery,
      status: 'Confirmed',
      confirmedAt: new Date().toISOString(),
      confirmationPhoto: photo,
      stockPostedAt: new Date().toISOString(),
    };
    deliveries[index] = updated;
    saveCollection('deliveries', deliveries);
    return updated;
  });
}

/**
 * Confirmed deliveries created before stock posting existed have no
 * `stockPostedAt` marker. Post their deduction once stock is available.
 */
export function repairUnpostedConfirmedDeliveries(): number {
  const candidates = readDeliveries().filter(
    (delivery) => delivery.status === 'Confirmed' && !delivery.stockPostedAt,
  );
  let repaired = 0;

  for (const candidate of candidates) {
    try {
      const didRepair = runTransaction(() => {
        const deliveries = readDeliveries();
        const index = deliveries.findIndex((delivery) => delivery.id === candidate.id);
        const current = deliveries[index];
        if (!current || current.status !== 'Confirmed' || current.stockPostedAt) {
          return false;
        }

        applyDeliveryStockMovement(current, 'OUT');
        deliveries[index] = {
          ...current,
          stockPostedAt: new Date().toISOString(),
        };
        saveCollection('deliveries', deliveries);
        return true;
      });
      if (didRepair) repaired += 1;
    } catch {
      // Insufficient stock or unavailable storage; retry on the next load.
    }
  }

  return repaired;
}

export function deleteDelivery(id: number): boolean {
  return runTransaction(() => {
    const deliveries = readDeliveries();
    if (!deliveries.some((delivery) => delivery.id === id)) return false;
    saveCollection(
      'deliveries',
      deliveries.filter((delivery) => delivery.id !== id),
    );
    return true;
  });
}
