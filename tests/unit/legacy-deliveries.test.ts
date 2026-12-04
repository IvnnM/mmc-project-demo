import { beforeEach, describe, expect, it } from 'vitest';
import { saveCollection } from '../../src/data/db';
import {
  getDeliveries,
  getDeliveryById,
  updateDeliveryStatus,
} from '../../src/data/queries/deliveries';
import { addPackage, deletePackage, getPackageById } from '../../src/data/queries/packages';
import { addProject } from '../../src/data/queries/projects';
import { installMemoryStorage } from './helpers';

function createProject() {
  return addProject({
    refNo: 'LEGACY-REF',
    name: 'Legacy Project',
    agency: 'Test Agency',
    contractAmount: 1_000_000,
    abc: 900_000,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'Ongoing',
    keystage: false,
  });
}

function createPackage(projectId: number) {
  return addPackage({ projectId, num: 1, width: 1, height: 1, length: 1 });
}

function seedLegacyDelivery(overrides: Record<string, unknown> = {}) {
  saveCollection('deliveries', [
    {
      id: 99,
      projectId: 1,
      deliveryNo: 'LEGACY-1',
      expectedDate: '2026-12-01',
      status: 'Pending',
      qrCode: 'http://localhost/#/confirm?deliveryId=99&token=legacy-token',
      confirmationToken: 'legacy-token',
      ...overrides,
    },
  ]);
}

describe('legacy delivery normalization', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('reads a delivery without packageIds as an empty array and persists the fix', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    seedLegacyDelivery({ projectId: project.id });

    const deliveries = getDeliveries();
    expect(deliveries).toHaveLength(1);
    expect(deliveries[0]?.packageIds).toEqual([]);
    expect(getDeliveryById(99)?.packageIds).toEqual([]);

    const updated = updateDeliveryStatus(99, 'Out for Delivery');
    expect(updated?.packageIds).toEqual([]);

    const stored = JSON.parse(
      localStorage.getItem('pgd:v1:deliveries') ?? '[]',
    ) as Array<{ packageIds?: unknown }>;
    expect(stored[0]?.packageIds).toEqual([]);

    expect(() => deletePackage(packageRecord.id)).not.toThrow();
    expect(getPackageById(packageRecord.id)).toBeUndefined();
  });

  it('migrates a singular packageId and still protects a referenced package', () => {
    const project = createProject();
    const packageRecord = createPackage(project.id);
    seedLegacyDelivery({ projectId: project.id, packageId: packageRecord.id });

    expect(getDeliveryById(99)?.packageIds).toEqual([packageRecord.id]);
    expect(() => deletePackage(packageRecord.id)).toThrow(/part of a delivery/);
    expect(getPackageById(packageRecord.id)).toBeDefined();
  });
});
