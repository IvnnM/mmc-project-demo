import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllDrafts,
  clearDraft,
  draftKeys,
  loadDraft,
  saveDraft,
} from '../../src/utils/drafts';
import { installMemoryStorage } from './helpers';

describe('form drafts', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('saves, loads, and clears a draft', () => {
    saveDraft(draftKeys.projectAdd, { refNo: 'REF-1' });

    expect(loadDraft(draftKeys.projectAdd)).toEqual({ refNo: 'REF-1' });

    clearDraft(draftKeys.projectAdd);
    expect(loadDraft(draftKeys.projectAdd)).toBeNull();
  });

  it('clears all drafts without touching tracker data', () => {
    saveDraft(draftKeys.projectAdd, { refNo: 'REF-1' });
    saveDraft(draftKeys.deliveryAdd, { deliveryNo: 'DEL-1' });
    localStorage.setItem('pgd:v1:projects', '[{"id":1}]');

    clearAllDrafts();

    expect(loadDraft(draftKeys.projectAdd)).toBeNull();
    expect(loadDraft(draftKeys.deliveryAdd)).toBeNull();
    expect(localStorage.getItem('pgd:v1:projects')).toBe('[{"id":1}]');
  });
});
