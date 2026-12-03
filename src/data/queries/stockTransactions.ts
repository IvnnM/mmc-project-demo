import type { Item, StockTransaction, StockType } from '../../types/entities';
import { getCollection, nextId, runTransaction, saveCollection } from '../db';
import { getPackageById } from './packages';

export interface StockTransactionInput {
  projectId: number;
  packageId: number;
  itemId: number;
  type: StockType;
  quantity: number;
  reference: string;
}

export interface PackageStockTransactionInput {
  projectId: number;
  packageId: number;
  packageCount: number;
  type: StockType;
  reference: string;
}

export function getStockTransactions(
  filters: { projectId?: number; packageId?: number; itemId?: number } = {},
): StockTransaction[] {
  let transactions = getCollection<StockTransaction>('stockTransactions');
  if (filters.projectId) {
    transactions = transactions.filter(
      (transaction) => transaction.projectId === filters.projectId,
    );
  }
  if (filters.packageId) {
    transactions = transactions.filter(
      (transaction) => transaction.packageId === filters.packageId,
    );
  }
  if (filters.itemId) {
    transactions = transactions.filter(
      (transaction) => transaction.itemId === filters.itemId,
    );
  }
  return transactions.sort((a, b) => b.id - a.id);
}

export function getStockOnHand(itemId: number): number {
  return getCollection<StockTransaction>('stockTransactions')
    .filter((transaction) => transaction.itemId === itemId)
    .reduce(
      (total, transaction) =>
        total + (transaction.type === 'IN' ? transaction.quantity : -transaction.quantity),
      0,
    );
}

export function addStockTransaction(input: StockTransactionInput): StockTransaction {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new Error('Transaction quantity must be greater than zero.');
  }

  return runTransaction(() => {
    const packageRecord = getPackageById(input.packageId);
    if (!packageRecord) throw new Error('Package not found.');

    const item = getCollection<Item>('items').find(
      (itemRecord) => itemRecord.id === input.itemId,
    );
    if (!item) throw new Error('Item not found.');
    if (
      packageRecord.projectId !== input.projectId ||
      item.projectId !== input.projectId ||
      item.packageId !== packageRecord.id
    ) {
      throw new Error('Project, package, and item references are inconsistent.');
    }

    if (input.type === 'OUT') {
      const onHand = getStockOnHand(item.id);
      if (onHand < input.quantity) {
        throw new Error(
          `Insufficient stock for ${item.name}. Only ${onHand} ${item.unit} available.`,
        );
      }
    }

    const transactions = getCollection<StockTransaction>('stockTransactions');
    const transaction: StockTransaction = {
      id: nextId(transactions),
      projectId: input.projectId,
      packageId: input.packageId,
      itemId: input.itemId,
      type: input.type,
      quantity: input.quantity,
      reference: input.reference.trim(),
      createdAt: new Date().toISOString(),
    };
    saveCollection('stockTransactions', [...transactions, transaction]);
    return transaction;
  });
}

export function addPackageStockTransactions(
  input: PackageStockTransactionInput,
): StockTransaction[] {
  if (!Number.isInteger(input.packageCount) || input.packageCount <= 0) {
    throw new Error('Number of packages must be a positive whole number.');
  }

  return runTransaction(() => {
    const packageRecord = getPackageById(input.packageId);
    if (!packageRecord) throw new Error('Package not found.');
    if (packageRecord.projectId !== input.projectId) {
      throw new Error('Project and package references are inconsistent.');
    }

    const items = getCollection<Item>('items').filter(
      (item) => item.packageId === packageRecord.id,
    );
    if (items.length === 0) {
      throw new Error('This package has no items.');
    }

    const movements = items
      .map((item) => ({
        item,
        quantity: item.quantity * input.packageCount,
      }))
      .filter((movement) => movement.quantity > 0);

    if (movements.length === 0) {
      throw new Error('This package has no item quantities to move.');
    }

    for (const movement of movements) {
      if (input.type === 'OUT') {
        const onHand = getStockOnHand(movement.item.id);
        if (onHand < movement.quantity) {
          throw new Error(
            `Insufficient stock for ${movement.item.name}. Need ${movement.quantity} ${movement.item.unit}, only ${onHand} available.`,
          );
        }
      }
    }

    const transactions = getCollection<StockTransaction>('stockTransactions');
    let transactionId = nextId(transactions);
    const createdAt = new Date().toISOString();
    const reference = input.reference.trim();
    const newTransactions: StockTransaction[] = movements.map((movement) => ({
      id: transactionId++,
      projectId: packageRecord.projectId,
      packageId: packageRecord.id,
      itemId: movement.item.id,
      type: input.type,
      quantity: movement.quantity,
      packageCount: input.packageCount,
      reference,
      createdAt,
    }));

    saveCollection('stockTransactions', [...transactions, ...newTransactions]);
    return newTransactions;
  });
}
