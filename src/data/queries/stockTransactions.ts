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

export function addStockTransaction(input: StockTransactionInput): StockTransaction {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new Error('Transaction quantity must be greater than zero.');
  }

  return runTransaction(() => {
    const packageRecord = getPackageById(input.packageId);
    if (!packageRecord) throw new Error('Package not found.');

    const items = getCollection<Item>('items');
    const itemIndex = items.findIndex((item) => item.id === input.itemId);
    const item = items[itemIndex];
    if (!item) throw new Error('Item not found.');
    if (
      packageRecord.projectId !== input.projectId ||
      item.projectId !== input.projectId ||
      item.packageId !== packageRecord.id
    ) {
      throw new Error('Project, package, and item references are inconsistent.');
    }

    if (input.type === 'OUT' && item.quantity < input.quantity) {
      throw new Error('Insufficient stock for this stock-out transaction.');
    }

    const nextQuantity =
      input.type === 'IN'
        ? item.quantity + input.quantity
        : item.quantity - input.quantity;
    items[itemIndex] = { ...item, quantity: nextQuantity };
    saveCollection('items', items);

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
