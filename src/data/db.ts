/// localStorage persistence layer — PhilGEPS Procurement Tracker

import type { Session } from '../types/entities';

const PREFIX = 'pgd:v1:';

export type CollectionName =
  | 'projects'
  | 'packages'
  | 'items'
  | 'deliveries'
  | 'stockTransactions';

function key(suffix: string): string {
  return PREFIX + suffix;
}

function readRaw(suffix: string): string | null {
  try {
    return localStorage.getItem(key(suffix));
  } catch {
    return null;
  }
}

function writeRaw(suffix: string, value: string): void {
  localStorage.setItem(key(suffix), value);
}

function removeRaw(suffix: string): void {
  try {
    localStorage.removeItem(key(suffix));
  } catch {
    // Nothing useful can be done if storage is unavailable during cleanup.
  }
}

export function getCollection<T>(name: CollectionName): T[] {
  const raw = readRaw(name);
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function saveCollection<T>(name: CollectionName, items: T[]): void {
  writeRaw(name, JSON.stringify(items));
}

export function getSession(): Session | null {
  const raw = readRaw('session');
  if (!raw) return null;

  try {
    const session = JSON.parse(raw) as Session;
    if (!session.userId || !session.role || !session.expiresAt) {
      removeRaw('session');
      return null;
    }
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      removeRaw('session');
      return null;
    }
    return session;
  } catch {
    removeRaw('session');
    return null;
  }
}

export function setSession(session: Session): void {
  writeRaw('session', JSON.stringify(session));
}

export function clearSession(): void {
  removeRaw('session');
}

/**
 * Removes every key owned by the tracker, including the session.
 * Unrelated keys in the same origin are left alone.
 */
export function clearAllData(): void {
  const keys: string[] = [];

  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const storageKey = localStorage.key(index);
      if (storageKey?.startsWith(PREFIX)) keys.push(storageKey);
    }
  } catch {
    return;
  }

  for (const storageKey of keys) {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Best-effort cleanup; continue removing the remaining tracker keys.
    }
  }
}

/**
 * Minimal transaction guard for localStorage. All prefixed keys are
 * snapshotted before the operation and restored if any write throws.
 */
export function runTransaction<T>(operation: () => T): T {
  const snapshot = new Map<string, string | null>();

  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const storageKey = localStorage.key(index);
      if (storageKey?.startsWith(PREFIX)) {
        snapshot.set(storageKey, localStorage.getItem(storageKey));
      }
    }
  } catch {
    // If storage cannot be read, let the operation report the real error.
  }

  try {
    return operation();
  } catch (error) {
    // Remove prefixed keys that did not exist before the failed operation.
    const currentKeys: string[] = [];
    try {
      for (let index = 0; index < localStorage.length; index += 1) {
        const storageKey = localStorage.key(index);
        if (storageKey?.startsWith(PREFIX)) currentKeys.push(storageKey);
      }
    } catch {
      // Nothing more can be done if storage cannot be read.
    }
    for (const storageKey of currentKeys) {
      if (!snapshot.has(storageKey)) {
        try {
          localStorage.removeItem(storageKey);
        } catch {
          // Best-effort rollback; preserve the original error below.
        }
      }
    }

    for (const [storageKey, value] of snapshot) {
      try {
        if (value === null) {
          localStorage.removeItem(storageKey);
        } else {
          localStorage.setItem(storageKey, value);
        }
      } catch {
        // Best-effort rollback; preserve the original error below.
      }
    }
    throw error;
  }
}

export function nextId(items: ReadonlyArray<{ id: number }>): number {
  return items.reduce((highest, item) => Math.max(highest, item.id), 0) + 1;
}
