import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllData, getCollection, saveCollection } from '../../src/data/db';
import {
  ensureInitialData,
  INITIAL_DATA,
  INITIAL_DATA_KEY,
  restoreInitialData,
} from '../../src/data/seed';
import type { Item, Package, Project } from '../../src/types/entities';
import { installMemoryStorage } from './helpers';

const existingProject: Project = {
  id: 9,
  refNo: 'EXISTING-001',
  name: 'Existing Initial Project',
  agency: 'DepEd',
  contractAmount: 1000,
  abc: 900,
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  status: 'Pending',
  keystage: false,
};

describe('initial data baseline', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('seeds the demo dataset when the browser has no data', () => {
    ensureInitialData();

    expect(getCollection<Project>('projects')).toHaveLength(3);
    expect(getCollection('packages')).toHaveLength(7);
    expect(getCollection('items')).toHaveLength(13);
    expect(getCollection('deliveries')).toHaveLength(2);
    expect(localStorage.getItem(INITIAL_DATA_KEY)).not.toBeNull();

    clearAllData();
    restoreInitialData();

    expect(getCollection<Project>('projects')).toHaveLength(3);
  });

  it('captures existing data as the protected baseline instead of replacing it', () => {
    saveCollection('projects', [existingProject]);

    ensureInitialData();

    expect(getCollection<Project>('projects')).toEqual([existingProject]);

    clearAllData();
    restoreInitialData();

    expect(getCollection<Project>('projects')).toEqual([existingProject]);
    expect(getCollection('packages')).toEqual([]);
  });

  it('adds version 2 packages and items to an existing baseline without resetting it', () => {
    const legacyPackages = INITIAL_DATA.packages.filter((packageRecord) => packageRecord.id <= 3);
    const legacyItems = INITIAL_DATA.items.filter((item) => item.id <= 5);

    saveCollection('projects', INITIAL_DATA.projects);
    saveCollection('packages', legacyPackages);
    saveCollection('items', legacyItems);
    saveCollection('deliveries', INITIAL_DATA.deliveries);
    localStorage.setItem(
      INITIAL_DATA_KEY,
      JSON.stringify({
        projects: INITIAL_DATA.projects,
        packages: legacyPackages,
        items: legacyItems,
        deliveries: INITIAL_DATA.deliveries,
        stockTransactions: [],
      }),
    );

    ensureInitialData();

    const projects = getCollection<Project>('projects');
    const packages = getCollection<Package>('packages');
    const items = getCollection<Item>('items');
    const project2 = projects.find((project) => project.refNo === 'DPWH-2024-015');
    const project3 = projects.find((project) => project.refNo === 'DEP-2024-032');

    expect(
      packages
        .filter((packageRecord) => packageRecord.projectId === project2?.id)
        .map((packageRecord) => packageRecord.num),
    ).toEqual(expect.arrayContaining([200, 201, 202]));
    expect(
      packages
        .filter((packageRecord) => packageRecord.projectId === project3?.id)
        .map((packageRecord) => packageRecord.num),
    ).toEqual(expect.arrayContaining([1, 2]));
    expect(items.filter((item) => item.projectId === project2?.id)).toHaveLength(6);
    expect(items.filter((item) => item.projectId === project3?.id)).toHaveLength(4);

    ensureInitialData();
    expect(getCollection('packages')).toHaveLength(7);
    expect(getCollection('items')).toHaveLength(13);

    clearAllData();
    restoreInitialData();

    expect(getCollection('packages')).toHaveLength(7);
    expect(getCollection('items')).toHaveLength(13);
  });
});
