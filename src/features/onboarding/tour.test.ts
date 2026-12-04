import { describe, it, expect, beforeEach } from 'vitest';
import { loadProgress, saveProgress } from './useTour';

describe('useTour storage', () => {
  beforeEach(() => localStorage.clear());

  it('loadProgress null when empty', () => {
    expect(loadProgress('/projects')).toBeNull();
  });

  it('save and load progress', () => {
    saveProgress('/projects', { done: false, step: 2 });
    expect(loadProgress('/projects')).toEqual({ done: false, step: 2 });
  });

  it('loadProgress null on corrupt', () => {
    localStorage.setItem('mmc-tour:/projects', '{bad');
    expect(loadProgress('/projects')).toBeNull();
  });
});
