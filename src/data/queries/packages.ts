import type { Delivery, Item, Package, StockTransaction } from '../../types/entities';
import { buildPackageQrValue, parsePackageQrValue } from '../../utils/qr';
import { getCollection, nextId, runTransaction, saveCollection } from '../db';
import { normalizeDelivery } from '../normalize';
import { getProjectById } from './projects';

export interface PackageInput {
  projectId: number;
  num: number;
  width: number;
  height: number;
  length: number;
}

function validateDimensions(input: PackageInput): void {
  if (!Number.isInteger(input.num) || input.num <= 0) {
    throw new Error('Package number must be a positive whole number.');
  }
  if (
    !Number.isFinite(input.width) ||
    !Number.isFinite(input.height) ||
    !Number.isFinite(input.length) ||
    input.width <= 0 ||
    input.height <= 0 ||
    input.length <= 0
  ) {
    throw new Error('Package dimensions must be positive numbers.');
  }
}

export function getPackages(filters: { projectId?: number } = {}): Package[] {
  let packages = getCollection<Package>('packages');
  if (filters.projectId) {
    packages = packages.filter((packageRecord) => packageRecord.projectId === filters.projectId);
  }
  return packages.sort((a, b) => b.id - a.id);
}

export function getPackageById(id: number): Package | undefined {
  return getCollection<Package>('packages').find((packageRecord) => packageRecord.id === id);
}

export function getPackagesByNumber(num: number): Package[] {
  return getCollection<Package>('packages')
    .filter((packageRecord) => packageRecord.num === num)
    .sort((a, b) => a.id - b.id);
}

export function getPackageByQrValue(value: string): Package | undefined {
  const packageId = parsePackageQrValue(value);
  return packageId ? getPackageById(packageId) : undefined;
}

export function addPackage(input: PackageInput): Package {
  validateDimensions(input);
  if (!getProjectById(input.projectId)) {
    throw new Error('Project not found.');
  }

  const packages = getCollection<Package>('packages');
  const id = nextId(packages);
  const packageRecord: Package = {
    ...input,
    id,
    qrCode: buildPackageQrValue(id),
    createdAt: new Date().toISOString(),
  };

  saveCollection('packages', [...packages, packageRecord]);
  return packageRecord;
}

export function updatePackage(
  id: number,
  updates: Partial<Omit<Package, 'id' | 'createdAt' | 'qrCode'>>,
): Package | undefined {
  const packages = getCollection<Package>('packages');
  const index = packages.findIndex((packageRecord) => packageRecord.id === id);
  const existing = packages[index];
  if (!existing) return undefined;

  if (updates.projectId !== undefined && updates.projectId !== existing.projectId) {
    throw new Error('A package cannot be moved to a different project.');
  }

  const updated: Package = {
    ...existing,
    ...updates,
    id: existing.id,
    projectId: existing.projectId,
    qrCode: existing.qrCode,
    createdAt: existing.createdAt,
  };
  validateDimensions(updated);
  packages[index] = updated;
  saveCollection('packages', packages);
  return updated;
}

export function deletePackage(id: number): boolean {
  const deliveriesUsingPackage = getCollection<Delivery>('deliveries')
    .map((delivery) => normalizeDelivery(delivery))
    .filter((delivery) => delivery.packageIds.includes(id));
  if (deliveriesUsingPackage.length > 0) {
    throw new Error('Cannot delete a package that is part of a delivery.');
  }

  return runTransaction(() => {
    const packages = getCollection<Package>('packages');
    if (!packages.some((packageRecord) => packageRecord.id === id)) return false;

    const items = getCollection<Item>('items').filter((item) => item.packageId === id);
    const itemIds = new Set(items.map((item) => item.id));

    saveCollection(
      'packages',
      packages.filter((packageRecord) => packageRecord.id !== id),
    );
    saveCollection(
      'items',
      getCollection<Item>('items').filter((item) => item.packageId !== id),
    );
    saveCollection(
      'stockTransactions',
      getCollection<StockTransaction>('stockTransactions').filter(
        (transaction) =>
          transaction.packageId !== id && !itemIds.has(transaction.itemId),
      ),
    );

    return true;
  });
}
