import type { Delivery, DeliveryStatus } from '../../types/entities';
import { buildConfirmationUrl, generateConfirmationToken } from '../../utils/qr';
import { getCollection, nextId, runTransaction, saveCollection } from '../db';
import { normalizeDelivery } from '../normalize';
import { getPackageById } from './packages';
import { getProjectById } from './projects';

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
    if (delivery.status === 'Confirmed') return delivery;

    const updated: Delivery = {
      ...delivery,
      status: 'Confirmed',
      confirmedAt: new Date().toISOString(),
      confirmationPhoto: photo,
    };
    deliveries[index] = updated;
    saveCollection('deliveries', deliveries);
    return updated;
  });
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
