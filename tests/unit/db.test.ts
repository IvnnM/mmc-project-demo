import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllData,
  clearSession,
  getCollection,
  getSession,
  nextId,
  runTransaction,
  saveCollection,
  setSession,
} from '../../src/data/db';
import type { Session } from '../../src/types/entities';
import { installMemoryStorage } from './helpers';

function validSession(): Session {
  const now = Date.now();
  return {
    userId: 1,
    role: 'SuperAdmin',
    loggedInAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 86_400_000).toISOString(),
  };
}

describe('localStorage data layer', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('stores and reads collections', () => {
    saveCollection('projects', [{ id: 1, name: 'Test project' }]);

    expect(getCollection<{ id: number; name: string }>('projects')).toEqual([
      { id: 1, name: 'Test project' },
    ]);
  });

  it('returns an empty collection for missing or corrupt data', () => {
    expect(getCollection('projects')).toEqual([]);

    localStorage.setItem('pgd:v1:projects', 'not-json');
    expect(getCollection('projects')).toEqual([]);
  });

  it('rolls back all prefixed writes when a transaction fails', () => {
    saveCollection('projects', [{ id: 1 }]);

    expect(() =>
      runTransaction(() => {
        saveCollection('projects', []);
        saveCollection('packages', [{ id: 1 }]);
        throw new Error('boom');
      }),
    ).toThrow('boom');

    expect(getCollection('projects')).toEqual([{ id: 1 }]);
    expect(getCollection('packages')).toEqual([]);
  });

  it('persists and clears sessions', () => {
    const session = validSession();
    setSession(session);

    expect(getSession()).toEqual(session);

    clearSession();
    expect(getSession()).toBeNull();
  });

  it('clears all tracker data without touching unrelated storage', () => {
    saveCollection('projects', [{ id: 1 }]);
    saveCollection('packages', [{ id: 1 }]);
    setSession(validSession());
    localStorage.setItem('pgd:draft:v1:project:add', '{"refNo":"draft"}');
    localStorage.setItem('unrelated-key', 'keep-me');

    clearAllData();

    expect(getCollection('projects')).toEqual([]);
    expect(getCollection('packages')).toEqual([]);
    expect(getSession()).toBeNull();
    expect(localStorage.getItem('pgd:draft:v1:project:add')).toBe('{"refNo":"draft"}');
    expect(localStorage.getItem('unrelated-key')).toBe('keep-me');
  });

  it('rejects and removes expired sessions', () => {
    setSession({
      ...validSession(),
      expiresAt: new Date(Date.now() - 1_000).toISOString(),
    });

    expect(getSession()).toBeNull();
    expect(localStorage.getItem('pgd:v1:session')).toBeNull();
  });

  it('allocates the next id', () => {
    expect(nextId([])).toBe(1);
    expect(nextId([{ id: 5 }, { id: 2 }])).toBe(6);
  });
});
