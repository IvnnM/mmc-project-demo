import type { Delivery, DeliveryStatus } from '../types/entities';

const DELIVERY_STATUSES: readonly DeliveryStatus[] = [
  'Pending',
  'Out for Delivery',
  'Confirmed',
];

const LEGACY_DELIVERY_STATUSES: Record<string, DeliveryStatus> = {
  'At Warehouse': 'Pending',
  'In Transit': 'Pending',
  Delivered: 'Out for Delivery',
};

interface LegacyDelivery extends Delivery {
  packageId?: unknown;
  package_ids?: unknown;
  packageIDs?: unknown;
  package_id?: unknown;
  packageID?: unknown;
  packages?: unknown;
}

function toPackageId(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return toPackageId((value as { id: unknown }).id);
  }
  return null;
}

function normalizePackageIds(record: LegacyDelivery): number[] {
  const candidate =
    record.packageIds ??
    record.package_ids ??
    record.packageIDs ??
    record.packageId ??
    record.package_id ??
    record.packageID ??
    record.packages;

  if (!Array.isArray(candidate)) {
    const singleId = toPackageId(candidate);
    return singleId === null ? [] : [singleId];
  }

  const packageIds = candidate
    .map((value) => toPackageId(value))
    .filter((value): value is number => value !== null);

  return [...new Set(packageIds)];
}

function normalizePackageQuantities(
  record: Delivery,
  packageIds: number[],
): Record<number, number> {
  const quantities: Record<number, number> = {};
  for (const packageId of packageIds) {
    const value = record.packageQuantities?.[packageId];
    quantities[packageId] =
      typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : 1;
  }
  return quantities;
}

/**
 * Normalizes records written by older app versions or incomplete local data.
 * Reads must never assume that every persisted delivery has the current shape.
 */
export function normalizeDelivery(record: Delivery): Delivery {
  const legacy = record as LegacyDelivery;
  const rawStatus = legacy.status as string;
  const status = DELIVERY_STATUSES.includes(rawStatus as DeliveryStatus)
    ? (rawStatus as DeliveryStatus)
    : LEGACY_DELIVERY_STATUSES[rawStatus] ?? 'Pending';
  const packageIds = normalizePackageIds(legacy);

  return {
    ...record,
    deliveryNo:
      typeof record.deliveryNo === 'string' && record.deliveryNo.trim() !== ''
        ? record.deliveryNo
        : `DEL-${record.id}`,
    expectedDate: typeof record.expectedDate === 'string' ? record.expectedDate : '',
    status,
    packageIds,
    packageQuantities: normalizePackageQuantities(record, packageIds),
    qrCode: typeof record.qrCode === 'string' ? record.qrCode : '',
    confirmationToken:
      typeof record.confirmationToken === 'string' ? record.confirmationToken : '',
  };
}
