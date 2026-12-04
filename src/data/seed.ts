import type {
  Delivery,
  DeliveryStatus,
  Item,
  Package,
  Project,
  StockTransaction,
} from "../types/entities";
import { buildConfirmationUrl, buildPackageQrValue } from "../utils/qr";
import { getCollection, nextId, saveCollection } from "./db";

export const INITIAL_DATA_KEY = "pgd:seed:v1:baseline";
const SEED_VERSION_KEY = "pgd:seed:v1:version";
const SEED_VERSION = 5;

export interface SeedCollections {
  projects: Project[];
  packages: Package[];
  items: Item[];
  deliveries: Delivery[];
  stockTransactions: StockTransaction[];
}

export const INITIAL_DATA: SeedCollections = {
  projects: [
    {
      id: 1,
      refNo: "DEP-2024-001",
      name: "Bayanihan Elementary Supplies",
      agency: "DepEd",
      contractAmount: 500000,
      abc: 450000,
      startDate: "2024-01-15",
      endDate: "2024-06-30",
      status: "Ongoing",
      keystage: true,
      createdAt: "2024-01-15T08:00:00.000Z",
    },
    {
      id: 2,
      refNo: "DPWH-2024-015",
      name: "Valley Public School Infrastructure",
      agency: "DPWH",
      contractAmount: 1200000,
      abc: 1100000,
      startDate: "2024-02-01",
      endDate: "2024-08-31",
      status: "Ongoing",
      keystage: false,
      createdAt: "2024-02-01T08:00:00.000Z",
    },
    {
      id: 3,
      refNo: "DEP-2024-032",
      name: "Pacyum Elementary Teaching Materials",
      agency: "DepEd",
      contractAmount: 320000,
      abc: 300000,
      startDate: "2024-03-10",
      endDate: "2024-09-15",
      status: "Delivered",
      keystage: false,
      createdAt: "2024-03-10T08:00:00.000Z",
    },
  ],
  packages: [
    {
      id: 1,
      projectId: 1,
      num: 100,
      width: 30,
      height: 20,
      length: 15,
      qrCode: buildPackageQrValue(1),
      createdAt: "2024-01-20T08:00:00.000Z",
    },
    {
      id: 2,
      projectId: 1,
      num: 50,
      width: 30,
      height: 20,
      length: 15,
      qrCode: buildPackageQrValue(2),
      createdAt: "2024-01-21T08:00:00.000Z",
    },
    {
      id: 3,
      projectId: 2,
      num: 200,
      width: 40,
      height: 25,
      length: 20,
      qrCode: buildPackageQrValue(3),
      createdAt: "2024-02-10T08:00:00.000Z",
    },
    {
      id: 4,
      projectId: 2,
      num: 2,
      width: 60,
      height: 40,
      length: 30,
      qrCode: buildPackageQrValue(4),
      createdAt: "2024-02-15T08:00:00.000Z",
    },
    {
      id: 5,
      projectId: 2,
      num: 202,
      width: 50,
      height: 35,
      length: 25,
      qrCode: buildPackageQrValue(5),
      createdAt: "2024-02-18T08:00:00.000Z",
    },
    {
      id: 6,
      projectId: 3,
      num: 1,
      width: 50,
      height: 35,
      length: 30,
      qrCode: buildPackageQrValue(6),
      createdAt: "2024-03-12T08:00:00.000Z",
    },
    {
      id: 7,
      projectId: 3,
      num: 201,
      width: 40,
      height: 30,
      length: 25,
      qrCode: buildPackageQrValue(7),
      createdAt: "2024-03-14T08:00:00.000Z",
    },
  ],
  items: [
    {
      id: 1,
      projectId: 1,
      packageId: 1,
      name: "Notebook",
      unit: "pcs",
      quantity: 50,
      unitCost: 50,
      createdAt: "2024-01-22T08:00:00.000Z",
    },
    {
      id: 2,
      projectId: 1,
      packageId: 2,
      name: "Notebook",
      unit: "pcs",
      quantity: 20,
      unitCost: 50,
      createdAt: "2024-01-22T08:05:00.000Z",
    },
    {
      id: 3,
      projectId: 1,
      packageId: 2,
      name: "Pen",
      unit: "pcs",
      quantity: 30,
      unitCost: 10,
      createdAt: "2024-01-22T08:10:00.000Z",
    },
    {
      id: 4,
      projectId: 2,
      packageId: 3,
      name: "Table",
      unit: "pcs",
      quantity: 5,
      unitCost: 5000,
      createdAt: "2024-02-12T08:00:00.000Z",
    },
    {
      id: 5,
      projectId: 2,
      packageId: 3,
      name: "Chair",
      unit: "pcs",
      quantity: 10,
      unitCost: 3000,
      createdAt: "2024-02-12T08:05:00.000Z",
    },
    {
      id: 6,
      projectId: 2,
      packageId: 4,
      name: "Armchair",
      unit: "pcs",
      quantity: 50,
      unitCost: 1200,
      createdAt: "2024-02-16T08:00:00.000Z",
    },
    {
      id: 7,
      projectId: 2,
      packageId: 4,
      name: "Teacher's Table",
      unit: "pcs",
      quantity: 5,
      unitCost: 7500,
      createdAt: "2024-02-16T08:05:00.000Z",
    },
    {
      id: 8,
      projectId: 2,
      packageId: 5,
      name: "Whiteboard",
      unit: "pcs",
      quantity: 10,
      unitCost: 3500,
      createdAt: "2024-02-19T08:00:00.000Z",
    },
    {
      id: 9,
      projectId: 2,
      packageId: 5,
      name: "Projector",
      unit: "pcs",
      quantity: 5,
      unitCost: 15000,
      createdAt: "2024-02-19T08:05:00.000Z",
    },
    {
      id: 10,
      projectId: 3,
      packageId: 6,
      name: "Chalk",
      unit: "box",
      quantity: 100,
      unitCost: 80,
      createdAt: "2024-03-13T08:00:00.000Z",
    },
    {
      id: 11,
      projectId: 3,
      packageId: 6,
      name: "Eraser",
      unit: "pcs",
      quantity: 50,
      unitCost: 25,
      createdAt: "2024-03-13T08:05:00.000Z",
    },
    {
      id: 12,
      projectId: 3,
      packageId: 7,
      name: "Notebook",
      unit: "pcs",
      quantity: 200,
      unitCost: 50,
      createdAt: "2024-03-15T08:00:00.000Z",
    },
    {
      id: 13,
      projectId: 3,
      packageId: 7,
      name: "Pencil",
      unit: "pcs",
      quantity: 300,
      unitCost: 15,
      createdAt: "2024-03-15T08:05:00.000Z",
    },
  ],
  deliveries: [
    {
      id: 1,
      projectId: 3,
      deliveryNo: "DEL-03-001",
      expectedDate: "2024-03-15",
      status: "Out for Delivery",
      packageIds: [6],
      qrCode: buildConfirmationUrl(1, "seed-token-1"),
      confirmationToken: "seed-token-1",
    },
    {
      id: 2,
      projectId: 3,
      deliveryNo: "DEL-03-002",
      expectedDate: "2024-04-01",
      status: "Pending",
      packageIds: [7],
      qrCode: buildConfirmationUrl(2, "seed-token-2"),
      confirmationToken: "seed-token-2",
    },
  ],
  stockTransactions: [],
};

// Records introduced in seed version 2. They are merged into existing
// baselines so updated demo data appears without wiping user-created records.
const VERSION_TWO_PACKAGE_IDS = new Set([4, 5, 6, 7]);
const VERSION_TWO_ITEM_IDS = new Set([6, 7, 8, 9, 10, 11, 12, 13]);

function readCurrentCollections(): SeedCollections {
  return {
    projects: getCollection<Project>("projects"),
    packages: getCollection<Package>("packages"),
    items: getCollection<Item>("items"),
    deliveries: getCollection<Delivery>("deliveries"),
    stockTransactions: getCollection<StockTransaction>("stockTransactions"),
  };
}

function hasAnyData(data: SeedCollections): boolean {
  return (
    data.projects.length > 0 ||
    data.packages.length > 0 ||
    data.items.length > 0 ||
    data.deliveries.length > 0 ||
    data.stockTransactions.length > 0
  );
}

function writeCollections(data: SeedCollections): void {
  saveCollection("projects", data.projects);
  saveCollection("packages", data.packages);
  saveCollection("items", data.items);
  saveCollection("deliveries", data.deliveries);
  saveCollection("stockTransactions", data.stockTransactions);
}

function readBaseline(): SeedCollections | null {
  try {
    const raw = localStorage.getItem(INITIAL_DATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SeedCollections>;
    return {
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      packages: Array.isArray(parsed.packages) ? parsed.packages : [],
      items: Array.isArray(parsed.items) ? parsed.items : [],
      deliveries: Array.isArray(parsed.deliveries) ? parsed.deliveries : [],
      stockTransactions: Array.isArray(parsed.stockTransactions)
        ? parsed.stockTransactions
        : [],
    };
  } catch {
    return null;
  }
}

function writeBaseline(data: SeedCollections): void {
  try {
    localStorage.setItem(INITIAL_DATA_KEY, JSON.stringify(data));
  } catch {
    // Initial data remains usable even if the baseline cannot be persisted.
  }
}

function readSeedVersion(): number {
  try {
    const value = Number(localStorage.getItem(SEED_VERSION_KEY));
    return Number.isInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function writeSeedVersion(): void {
  try {
    localStorage.setItem(SEED_VERSION_KEY, String(SEED_VERSION));
  } catch {
    // Storage being unavailable should not prevent the app from loading.
  }
}

function mergeVersionTwoDetails(target: SeedCollections): boolean {
  let changed = false;
  const seedProjects = new Map(
    INITIAL_DATA.projects.map((project) => [project.id, project]),
  );
  const packages = INITIAL_DATA.packages.filter((packageRecord) =>
    VERSION_TWO_PACKAGE_IDS.has(packageRecord.id),
  );
  const items = INITIAL_DATA.items.filter((item) =>
    VERSION_TWO_ITEM_IDS.has(item.id),
  );

  for (const packageTemplate of packages) {
    const seedProject = seedProjects.get(packageTemplate.projectId);
    const targetProject = seedProject
      ? target.projects.find((project) => project.refNo === seedProject.refNo)
      : undefined;
    if (!targetProject) continue;

    let targetPackage = target.packages.find(
      (packageRecord) =>
        packageRecord.projectId === targetProject.id &&
        packageRecord.num === packageTemplate.num,
    );
    if (!targetPackage) {
      const packageId = nextId(target.packages);
      targetPackage = {
        ...packageTemplate,
        id: packageId,
        projectId: targetProject.id,
        qrCode: buildPackageQrValue(packageId),
      };
      target.packages.push(targetPackage);
      changed = true;
    }

    for (const itemTemplate of items.filter(
      (item) => item.packageId === packageTemplate.id,
    )) {
      const exists = target.items.some(
        (item) =>
          item.packageId === targetPackage.id &&
          item.name === itemTemplate.name &&
          item.unit === itemTemplate.unit,
      );
      if (exists) continue;

      target.items.push({
        ...itemTemplate,
        id: nextId(target.items),
        projectId: targetProject.id,
        packageId: targetPackage.id,
      });
      changed = true;
    }
  }

  return changed;
}

function migrateVersionThreeDeliveries(target: SeedCollections): boolean {
  const projectThree = target.projects.find(
    (project) => project.refNo === "DEP-2024-032",
  );
  if (!projectThree) return false;

  const projectThreePackages = target.packages.filter(
    (packageRecord) => packageRecord.projectId === projectThree.id,
  );
  const pkgOne = projectThreePackages.find((pkg) => pkg.num === 1);
  const pkgTwo = projectThreePackages.find(
    (pkg) => pkg.num === 201 || pkg.num === 2,
  );

  const updatesByToken = new Map<
    string,
    { deliveryNo: string; packageIds: number[] }
  >([
    [
      "seed-token-1",
      {
        deliveryNo: "DEL-03-001",
        packageIds: pkgOne ? [pkgOne.id] : [],
      },
    ],
    [
      "seed-token-2",
      {
        deliveryNo: "DEL-03-002",
        packageIds: pkgTwo ? [pkgTwo.id] : [],
      },
    ],
  ]);

  let changed = false;
  target.deliveries = target.deliveries.map((delivery) => {
    const spec = delivery.confirmationToken
      ? updatesByToken.get(delivery.confirmationToken)
      : undefined;
    if (!spec) return delivery;

    const nextPackageIds =
      spec.packageIds.length > 0 ? spec.packageIds : delivery.packageIds;
    const sameProject = delivery.projectId === projectThree.id;
    const sameNo = delivery.deliveryNo === spec.deliveryNo;
    const samePackages =
      delivery.packageIds.length === nextPackageIds.length &&
      delivery.packageIds.every((id, index) => id === nextPackageIds[index]);

    if (sameProject && sameNo && samePackages) return delivery;

    changed = true;
    return {
      ...delivery,
      projectId: projectThree.id,
      deliveryNo: spec.deliveryNo,
      packageIds: nextPackageIds,
    };
  });

  return changed;
}

function migrateVersionFourPackageNumbers(target: SeedCollections): boolean {
  let changed = false;
  const projectTwo = target.projects.find(
    (project) => project.refNo === "DPWH-2024-015",
  );
  const projectThree = target.projects.find(
    (project) => project.refNo === "DEP-2024-032",
  );

  if (projectTwo) {
    const p2Packages = target.packages.filter(
      (pkg) => pkg.projectId === projectTwo.id,
    );
    const hasNum2 = p2Packages.some((pkg) => pkg.num === 2);
    const pkg201 = p2Packages.find((pkg) => pkg.num === 201);
    if (pkg201 && !hasNum2) {
      pkg201.num = 2;
      changed = true;
    }
  }

  if (projectThree) {
    const p3Packages = target.packages.filter(
      (pkg) => pkg.projectId === projectThree.id,
    );
    const hasNum201 = p3Packages.some((pkg) => pkg.num === 201);
    const pkg2 = p3Packages.find((pkg) => pkg.num === 2);
    if (pkg2 && !hasNum201) {
      pkg2.num = 201;
      changed = true;
    }
  }

  return changed;
}

function migrateVersionFiveDeliveryStatuses(target: SeedCollections): boolean {
  let changed = false;
  const legacyStatuses: Record<string, DeliveryStatus> = {
    "In Transit": "At Warehouse",
    Delivered: "Out for Delivery",
  };

  target.deliveries = target.deliveries.map((delivery) => {
    const nextStatus = legacyStatuses[delivery.status as string];
    if (!nextStatus) return delivery;
    changed = true;
    return { ...delivery, status: nextStatus };
  });

  return changed;
}

/**
 * Captures the dataset that existed when the app first ran as protected
 * initial data. Fresh browsers receive the demo dataset above. A baseline is
 * never overwritten, so logout can restore the original records.
 */
export function ensureInitialData(): void {
  const baseline = readBaseline();
  if (!baseline) {
    const current = readCurrentCollections();
    const initial = hasAnyData(current) ? current : INITIAL_DATA;
    writeBaseline(initial);

    if (!hasAnyData(current)) {
      writeCollections(initial);
    }
    writeSeedVersion();
    return;
  }

  const version = readSeedVersion();
  if (version >= SEED_VERSION) return;

  const current = readCurrentCollections();
  let baselineChanged = false;
  let currentChanged = false;

  if (version < 2) {
    baselineChanged = mergeVersionTwoDetails(baseline) || baselineChanged;
    currentChanged = mergeVersionTwoDetails(current) || currentChanged;
  }

  if (version < 3) {
    baselineChanged =
      migrateVersionThreeDeliveries(baseline) || baselineChanged;
    currentChanged = migrateVersionThreeDeliveries(current) || currentChanged;
  }

  if (version < 4) {
    baselineChanged =
      migrateVersionFourPackageNumbers(baseline) || baselineChanged;
    currentChanged =
      migrateVersionFourPackageNumbers(current) || currentChanged;
  }

  if (version < 5) {
    baselineChanged =
      migrateVersionFiveDeliveryStatuses(baseline) || baselineChanged;
    currentChanged =
      migrateVersionFiveDeliveryStatuses(current) || currentChanged;
  }

  if (baselineChanged) writeBaseline(baseline);
  if (currentChanged) writeCollections(current);
  writeSeedVersion();
}

/** Restores the protected initial dataset after user-created data is cleared. */
export function restoreInitialData(): void {
  writeCollections(readBaseline() ?? INITIAL_DATA);
}
