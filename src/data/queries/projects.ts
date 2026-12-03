import type {
  Delivery,
  Item,
  Package,
  Project,
  StockTransaction,
} from '../../types/entities';
import { getCollection, nextId, runTransaction, saveCollection } from '../db';

export interface ProjectFilters {
  year?: string;
  agency?: string;
  status?: string;
  search?: string;
}

export interface ProjectDeleteSummary {
  packages: number;
  items: number;
  deliveries: number;
  stockTransactions: number;
  confirmationPhotos: number;
}

export interface ProjectCascadeResult extends ProjectDeleteSummary {
  deletedProject: Project;
}

function collectProjectDependents(projectId: number) {
  const packages = getCollection<Package>('packages').filter(
    (packageRecord) => packageRecord.projectId === projectId,
  );
  const packageIds = new Set(packages.map((packageRecord) => packageRecord.id));
  const items = getCollection<Item>('items').filter(
    (item) => item.projectId === projectId || packageIds.has(item.packageId),
  );
  const itemIds = new Set(items.map((item) => item.id));
  const deliveries = getCollection<Delivery>('deliveries').filter(
    (delivery) => delivery.projectId === projectId,
  );
  const stockTransactions = getCollection<StockTransaction>('stockTransactions').filter(
    (transaction) =>
      transaction.projectId === projectId ||
      packageIds.has(transaction.packageId) ||
      itemIds.has(transaction.itemId),
  );

  return { packages, items, deliveries, stockTransactions };
}

export function getProjects(filters: ProjectFilters = {}): Project[] {
  let projects = getCollection<Project>('projects');

  if (filters.year) {
    projects = projects.filter((project) => project.startDate?.slice(0, 4) === filters.year);
  }
  if (filters.agency) {
    projects = projects.filter((project) => project.agency === filters.agency);
  }
  if (filters.status) {
    projects = projects.filter((project) => project.status === filters.status);
  }
  if (filters.search) {
    const search = filters.search.trim().toLowerCase();
    projects = projects.filter(
      (project) =>
        project.name.toLowerCase().includes(search) ||
        project.refNo.toLowerCase().includes(search) ||
        project.agency.toLowerCase().includes(search),
    );
  }

  return projects.sort((a, b) => b.id - a.id);
}

export function getProjectById(id: number): Project | undefined {
  return getCollection<Project>('projects').find((project) => project.id === id);
}

export function addProject(input: Omit<Project, 'id' | 'createdAt'>): Project {
  const projects = getCollection<Project>('projects');
  const project: Project = {
    ...input,
    id: nextId(projects),
    createdAt: new Date().toISOString(),
  };
  saveCollection('projects', [...projects, project]);
  return project;
}

export function updateProject(
  id: number,
  updates: Partial<Omit<Project, 'id' | 'createdAt'>>,
): Project | undefined {
  const projects = getCollection<Project>('projects');
  const index = projects.findIndex((project) => project.id === id);
  const existing = projects[index];
  if (!existing) return undefined;

  const updated: Project = {
    ...existing,
    ...updates,
    id: existing.id,
    createdAt: existing.createdAt,
  };
  projects[index] = updated;
  saveCollection('projects', projects);
  return updated;
}

export function getProjectDeleteSummary(projectId: number): ProjectDeleteSummary {
  const dependents = collectProjectDependents(projectId);
  return {
    packages: dependents.packages.length,
    items: dependents.items.length,
    deliveries: dependents.deliveries.length,
    stockTransactions: dependents.stockTransactions.length,
    confirmationPhotos: dependents.deliveries.filter(
      (delivery) => Boolean(delivery.confirmationPhoto),
    ).length,
  };
}

export function deleteProject(projectId: number): ProjectCascadeResult | null {
  return runTransaction(() => {
    const projects = getCollection<Project>('projects');
    const project = projects.find((candidate) => candidate.id === projectId);
    if (!project) return null;

    const dependents = collectProjectDependents(projectId);
    const packageIds = new Set(
      dependents.packages.map((packageRecord) => packageRecord.id),
    );
    const itemIds = new Set(dependents.items.map((item) => item.id));

    saveCollection(
      'projects',
      projects.filter((candidate) => candidate.id !== projectId),
    );
    saveCollection(
      'packages',
      getCollection<Package>('packages').filter(
        (packageRecord) => packageRecord.projectId !== projectId,
      ),
    );
    saveCollection(
      'items',
      getCollection<Item>('items').filter(
        (item) =>
          item.projectId !== projectId &&
          !packageIds.has(item.packageId) &&
          !itemIds.has(item.id),
      ),
    );
    saveCollection(
      'deliveries',
      getCollection<Delivery>('deliveries').filter(
        (delivery) => delivery.projectId !== projectId,
      ),
    );
    saveCollection(
      'stockTransactions',
      getCollection<StockTransaction>('stockTransactions').filter(
        (transaction) =>
          transaction.projectId !== projectId &&
          !packageIds.has(transaction.packageId) &&
          !itemIds.has(transaction.itemId),
      ),
    );

    return {
      deletedProject: project,
      packages: dependents.packages.length,
      items: dependents.items.length,
      deliveries: dependents.deliveries.length,
      stockTransactions: dependents.stockTransactions.length,
      confirmationPhotos: dependents.deliveries.filter(
        (delivery) => Boolean(delivery.confirmationPhoto),
      ).length,
    };
  });
}
