import type { Item, StockTransaction } from '../../types/entities';
import { getCollection, nextId, runTransaction, saveCollection } from '../db';
import { getPackageById } from './packages';

export interface ItemInput {
  packageId: number;
  name: string;
  unit: string;
  quantity: number;
  unitCost: number;
}

function validateItemValues(name: string, unit: string, quantity: number, unitCost: number): void {
  if (!name) throw new Error('Item name is required.');
  if (!unit) throw new Error('Item unit is required.');
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error('Item quantity must be zero or greater.');
  }
  if (!Number.isFinite(unitCost) || unitCost < 0) {
    throw new Error('Item unit cost must be zero or greater.');
  }
}

export function getItems(
  filters: { packageId?: number; projectId?: number } = {},
): Item[] {
  let items = getCollection<Item>('items');
  if (filters.packageId) {
    items = items.filter((item) => item.packageId === filters.packageId);
  }
  if (filters.projectId) {
    items = items.filter((item) => item.projectId === filters.projectId);
  }
  return items.sort((a, b) => b.id - a.id);
}

export function getItemById(id: number): Item | undefined {
  return getCollection<Item>('items').find((item) => item.id === id);
}

export function addItem(input: ItemInput): Item {
  const packageRecord = getPackageById(input.packageId);
  if (!packageRecord) throw new Error('Package not found.');

  const name = input.name.trim();
  const unit = input.unit.trim();
  validateItemValues(name, unit, input.quantity, input.unitCost);

  const items = getCollection<Item>('items');
  const item: Item = {
    id: nextId(items),
    projectId: packageRecord.projectId,
    packageId: packageRecord.id,
    name,
    unit,
    quantity: input.quantity,
    unitCost: input.unitCost,
    createdAt: new Date().toISOString(),
  };

  saveCollection('items', [...items, item]);
  return item;
}

export function updateItem(
  id: number,
  updates: Partial<Omit<Item, 'id' | 'projectId' | 'createdAt'>>,
): Item | undefined {
  const items = getCollection<Item>('items');
  const index = items.findIndex((item) => item.id === id);
  const existing = items[index];
  if (!existing) return undefined;

  const nextPackageId = updates.packageId ?? existing.packageId;
  const packageRecord = getPackageById(nextPackageId);
  if (!packageRecord) throw new Error('Package not found.');

  const name = updates.name?.trim() ?? existing.name;
  const unit = updates.unit?.trim() ?? existing.unit;
  const quantity = updates.quantity ?? existing.quantity;
  const unitCost = updates.unitCost ?? existing.unitCost;
  validateItemValues(name, unit, quantity, unitCost);

  const updated: Item = {
    ...existing,
    ...updates,
    id: existing.id,
    projectId: packageRecord.projectId,
    packageId: packageRecord.id,
    name,
    unit,
    quantity,
    unitCost,
    createdAt: existing.createdAt,
  };

  items[index] = updated;
  saveCollection('items', items);
  return updated;
}

export function deleteItem(id: number): boolean {
  return runTransaction(() => {
    const items = getCollection<Item>('items');
    if (!items.some((item) => item.id === id)) return false;

    saveCollection(
      'items',
      items.filter((item) => item.id !== id),
    );
    saveCollection(
      'stockTransactions',
      getCollection<StockTransaction>('stockTransactions').filter(
        (transaction) => transaction.itemId !== id,
      ),
    );
    return true;
  });
}
