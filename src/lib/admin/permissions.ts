/**
 * Role-based access control for the merchant back-office.
 *
 * Four roles map to a fixed set of permissions. The UI reads these to gate
 * navigation, hide write actions and disable forms. This mirrors the shape of
 * a real RBAC layer so it could be swapped for server-enforced rules later.
 */

import type { AdminRole, AdminUser, Permission } from './types';

export const ROLE_META: Record<
  AdminRole,
  { label: string; description: string; tone: 'neutral' | 'info' | 'progress' | 'success' }
> = {
  owner: {
    label: 'Owner',
    description: 'Full access to every module, setting and team member.',
    tone: 'success',
  },
  manager: {
    label: 'Store manager',
    description: 'Runs day-to-day operations: products, orders, customers, discounts.',
    tone: 'progress',
  },
  fulfilment: {
    label: 'Fulfilment',
    description: 'Picks, packs and ships orders; manages stock levels.',
    tone: 'info',
  },
  analyst: {
    label: 'Analyst',
    description: 'Read-only access to data, plus report exports.',
    tone: 'neutral',
  },
};

const ALL_PERMISSIONS: Permission[] = [
  'dashboard:view',
  'products:read',
  'products:write',
  'inventory:read',
  'inventory:write',
  'orders:read',
  'orders:write',
  'customers:read',
  'customers:write',
  'analytics:view',
  'reports:export',
  'discounts:read',
  'discounts:write',
  'reviews:moderate',
  'settings:write',
  'team:manage',
];

export const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  owner: ALL_PERMISSIONS,
  manager: [
    'dashboard:view',
    'products:read',
    'products:write',
    'inventory:read',
    'inventory:write',
    'orders:read',
    'orders:write',
    'customers:read',
    'customers:write',
    'analytics:view',
    'reports:export',
    'discounts:read',
    'discounts:write',
    'reviews:moderate',
  ],
  fulfilment: [
    'dashboard:view',
    'products:read',
    'inventory:read',
    'inventory:write',
    'orders:read',
    'orders:write',
    'customers:read',
  ],
  analyst: [
    'dashboard:view',
    'products:read',
    'inventory:read',
    'orders:read',
    'customers:read',
    'analytics:view',
    'reports:export',
    'discounts:read',
  ],
};

export function hasPermission(role: AdminRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function hasAnyPermission(role: AdminRole, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

export function hasAllPermissions(role: AdminRole, permissions: Permission[]): boolean {
  return permissions.every((p) => hasPermission(role, p));
}

/* ------------------------------------------------------------------ */
/* Demo accounts                                                       */
/* ------------------------------------------------------------------ */

export type DemoAccount = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: AdminRole;
  title: string;
};

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'usr-owner',
    name: 'Aashish Thapa',
    email: 'owner@chaiandco.example',
    password: 'chaico',
    role: 'owner',
    title: 'Founder & owner',
  },
  {
    id: 'usr-manager',
    name: 'Muna Gurung',
    email: 'manager@chaiandco.example',
    password: 'chaico',
    role: 'manager',
    title: 'Store manager',
  },
  {
    id: 'usr-fulfilment',
    name: 'Bedan Karki',
    email: 'fulfilment@chaiandco.example',
    password: 'chaico',
    role: 'fulfilment',
    title: 'Fulfilment lead',
  },
  {
    id: 'usr-analyst',
    name: 'Priya Shrestha',
    email: 'analyst@chaiandco.example',
    password: 'chaico',
    role: 'analyst',
    title: 'Data analyst',
  },
];

export function authenticate(email: string, password: string): AdminUser | null {
  const account = DEMO_ACCOUNTS.find(
    (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
  );
  if (!account) return null;
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    title: account.title,
    avatarInitials: account.name
      .split(' ')
      .map((w) => w[0]!.toUpperCase())
      .join(''),
    lastActiveAt: new Date().toISOString(),
  };
}

/** Map a permissions list to a friendly summary for tooltips. */
export function summarisePermissions(role: AdminRole): string {
  const perms = ROLE_PERMISSIONS[role];
  return `${perms.length} of ${ALL_PERMISSIONS.length} permissions`;
}

export const ALL_ROLE_PERMISSIONS = ROLE_PERMISSIONS;
export const ALL_PERMISSION_KEYS = ALL_PERMISSIONS;
