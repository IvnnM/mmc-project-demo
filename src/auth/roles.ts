import type { Role } from '../types/entities';

export const DEFAULT_CREDENTIALS = {
  email: 'demo@demo.example',
  password: 'demo',
} as const;

export interface RoleDefinition {
  name: string;
  description: string;
  nav: string[];
  canWrite: boolean;
}

export const ROLES: Record<Role, RoleDefinition> = {
  SuperAdmin: {
    name: 'Super Admin',
    description: 'Full access to projects, packages, deliveries, inventory, and confirmation.',
    nav: ['projects', 'deliveries', 'scan'],
    canWrite: true,
  },
  Viewer: {
    name: 'Viewer',
    description: 'Read-only access to projects, packages, deliveries, and KPIs.',
    nav: ['projects', 'deliveries'],
    canWrite: false,
  },
};

export const ROLE_OPTIONS: Role[] = ['SuperAdmin', 'Viewer'];

export function canWrite(role: Role | null | undefined): boolean {
  return role === 'SuperAdmin';
}

export function canAccess(role: Role | null | undefined, item: string): boolean {
  if (!role) return false;
  return ROLES[role].nav.includes(item);
}

export function getLandingPage(role: Role | null | undefined): string {
  return role ? '/projects' : '/login';
}
