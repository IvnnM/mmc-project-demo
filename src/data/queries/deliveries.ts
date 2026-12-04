import type { Delivery, DeliveryStatus, StockType } from '../../types/entities';
import { buildConfirmationUrl, generateConfirmationToken } from '../../utils/qr';
import { getCollection, nextId, runTransaction, saveCollection } from '../db';
import { normalizeDelivery } from '../normalize';
import { getItems } from './items';
import { getPackageById } from './packages';
import { getProjectById } from './projects';
import {
  addPackageStockTransactions,
  validatePackageStockAvailability,
} from './stockTransactions';

const NEXT_DELIVERY_STATUS: Record<DeliveryStatus, DeliveryStatus | null> = {
  Pending: 'At Warehouse',
  'At Warehouse': 'Out for Delivery',
  'Out for Delivery': 'Confirmed',
  Confirmed: null,
};

/** Moves each package's item quantities between on-hand stock and the delivery. */
function applyDeliveryStockMovement(delivery: Delivery, type: StockType): void {
  const requests = (delivery.packageIds ?? [])
    .map((packageId) => ({
      packageId,
      packageCount: delivery.packageQuantities?.[packageId] ?? 1,
    }))
    .filter((request) =>
      getItems({ packageId: request.packageId }).some((item) => item.quantity > 0),
    );

  if (type === 'OUT') validatePackageStockAvailability(requests);

  for (const request of requests) {
    addPackageStockTransactions({
      projectId: delivery.projectId,
      ...request,
      type,
      reference: `Delivery ${delivery.deliveryNo}`,
    });
  }
}

function readDeliveries(): Delivery[] {
  return getCollection<Delivery>('deliveries').map((delivery) => normalizeDelivery(delivery));
}

export interface DeliveryInput {
  projectId: number;
  deliveryNo: string;
  expectedDate: string;
  status?: DeliveryStatus;
  packageIds: number[];
  packageQuantities?: Record<number, number>;
}

function normalizePackageQuantities(
  packageIds: number[],
  quantities?: Record<number, number>,
): Record<number, number> {
  const normalized: Record<number, number> = {};
  for (const packageId of packageIds) {
    const quantity = quantities?.[packageId];
    normalized[packageId] =
      typeof quantity === 'number' && Number.isInteger(quantity) && quantity > 0
        ? quantity
        : 1;
  }
  return normalized;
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
  const packageQuantities = normalizePackageQuantities(
    packageIds,
    input.packageQuantities,
  );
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
      packageQuantities,
      qrCode: buildConfirmationUrl(id, confirmationToken),
      confirmationToken,
    };

    applyDeliveryStockMovement(delivery, 'OUT');
    delivery.stockDeductedAt = new Date().toISOString();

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
    const packageQuantities = normalizePackageQuantities(
      packageIds,
      updates.packageQuantities ?? existing.packageQuantities,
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
      packageQuantities,
      confirmedAt,
      qrCode: existing.qrCode,
      confirmationToken: existing.confirmationToken,
    };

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

    const updated: Delivery = {
      ...existing,
      status,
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

export function advanceDelivery(
  id: number,
  token: string,
  photo?: string,
): Delivery {
  if (photo !== undefined && !photo.startsWith('data:image/')) {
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

    const nextStatus = NEXT_DELIVERY_STATUS[delivery.status];
    if (!nextStatus) return delivery;
    if (nextStatus === 'Confirmed' && !photo) {
      throw new Error('A confirmation photo is required.');
    }

    const updated: Delivery = {
      ...delivery,
      status: nextStatus,
      ...(nextStatus === 'Confirmed'
        ? { confirmedAt: new Date().toISOString(), confirmationPhoto: photo }
        : {}),
    };
    deliveries[index] = updated;
    saveCollection('deliveries', deliveries);
    return updated;
  });
}

export function deleteDelivery(id: number): boolean {
  return runTransaction(() => {
    const deliveries = readDeliveries();
    const delivery = deliveries.find((record) => record.id === id);
    if (!delivery) return false;

    if (delivery.stockDeductedAt) {
      applyDeliveryStockMovement(delivery, 'IN');
    }

    saveCollection(
      'deliveries',
      deliveries.filter((record) => record.id !== id),
    );
    return true;
  });
}
