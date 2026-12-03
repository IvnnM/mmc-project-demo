const DRAFT_PREFIX = 'pgd:draft:v1:';

function storageKey(key: string): string {
  return `${DRAFT_PREFIX}${key}`;
}

export function loadDraft<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(storageKey(key));
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveDraft<T>(key: string, value: T): void {
  try {
    localStorage.setItem(storageKey(key), JSON.stringify(value));
  } catch {
    // Drafts are a convenience; the form still works if storage is unavailable.
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(storageKey(key));
  } catch {
    // Ignore cleanup failures.
  }
}

export function clearAllDrafts(): void {
  const keys: string[] = [];

  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const storageKey = localStorage.key(index);
      if (storageKey?.startsWith(DRAFT_PREFIX)) keys.push(storageKey);
    }
  } catch {
    return;
  }

  for (const storageKey of keys) {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Best-effort cleanup; continue removing the remaining drafts.
    }
  }
}

export const draftKeys = {
  projectAdd: 'project:add',
  projectEdit: (id: number) => `project:edit:${id}`,
  packageAdd: (projectId: number) => `package:add:${projectId}`,
  itemAdd: (packageId: number) => `item:add:${packageId}`,
  deliveryAdd: 'delivery:add',
};
