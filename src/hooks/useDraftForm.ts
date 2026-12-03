import { useCallback, useRef, useState } from 'react';
import { clearDraft, loadDraft, saveDraft } from '../utils/drafts';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Keeps a form draft in storage while it is being edited.
 *
 * Closing a modal should not lose typed values. The form only clears its draft
 * after a successful save or an explicit discard/reset action.
 */
export function useDraftForm<T>(initialValue: T) {
  const [form, setForm] = useState<T>(initialValue);
  const [draftRestored, setDraftRestored] = useState(false);
  const activeKey = useRef<string | null>(null);

  const load = useCallback((key: string | null, fallback: T): T => {
    activeKey.current = key;
    const draft = key ? loadDraft<T>(key) : null;
    const value =
      isPlainObject(draft) && isPlainObject(fallback)
        ? ({ ...fallback, ...draft } as T)
        : (draft ?? fallback);
    setForm(value);
    setDraftRestored(draft !== null);
    return value;
  }, []);

  const update = useCallback((next: T | ((previous: T) => T)) => {
    setForm((previous) => {
      const value =
        typeof next === 'function' ? (next as (previous: T) => T)(previous) : next;
      if (activeKey.current) saveDraft(activeKey.current, value);
      return value;
    });
  }, []);

  const reset = useCallback((fallback: T) => {
    if (activeKey.current) clearDraft(activeKey.current);
    setForm(fallback);
    setDraftRestored(false);
  }, []);

  const clear = useCallback((fallback: T) => {
    if (activeKey.current) clearDraft(activeKey.current);
    setForm(fallback);
    setDraftRestored(false);
  }, []);

  return { form, update, load, reset, clear, draftRestored };
}
