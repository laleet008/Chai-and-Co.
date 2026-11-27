import type { Permission } from '@/lib/admin/types';

export type AdminNavBadge = 'pending-orders' | 'low-stock' | 'pending-reviews' | 'unread';

export type AdminNavItem = {
  id: string;
  label: string;
  href: string;
  /** Key into `ADMIN_ICON_MAP`. */
  icon: string;
  permission: Permission;
  badge?: AdminNavBadge;
  /** Extra path prefixes that should mark this item active. */
  match?: string[];
  description?: string;
};

export type AdminNavSection = {
  id: string;
  label: string;
  items: AdminNavItem[];
};

export const ADMIN_NAV: AdminNavSection[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        href: '/admin/dashboard',
        icon: 'dashboard',
        permission: 'dashboard:view',
        description: 'Live trading snapshot'
      },
      {
        id: 'analytics',
        label: 'Analytics',
        href: '/admin/analytics',
        icon: 'analytics',
        permission: 'analytics:view',
        description: 'Sales and customer insight'
      },
      {
        id: 'reports',
        label: 'Reports',
        href: '/admin/reports',
        icon: 'reports',
        permission: 'reports:export',
        description: 'Scheduled exports'
      }
    ]
  },
  {
    id: 'commerce',
    label: 'Commerce',
    items: [
      {
        id: 'orders',
        label: 'Orders',
        href: '/admin/orders',
        icon: 'orders',
        permission: 'orders:read',
        badge: 'pending-orders',
        match: ['/admin/orders'],
        description: 'Fulfilment queue'
      },
      {
        id: 'products',
        label: 'Products',
        href: '/admin/products',
        icon: 'products',
        permission: 'products:read',
        match: ['/admin/products'],
        description: 'Catalogue'
      },
      {
        id: 'inventory',
        label: 'Inventory',
        href: '/admin/inventory',
        icon: 'inventory',
        permission: 'inventory:read',
        badge: 'low-stock',
        description: 'Stock and batches'
      },
      {
        id: 'discounts',
        label: 'Discounts',
        href: '/admin/discounts',
        icon: 'discounts',
        permission: 'discounts:read',
        description: 'Campaigns and codes'
      }
    ]
  },
  {
    id: 'people',
    label: 'People',
    items: [
      {
        id: 'customers',
        label: 'Customers',
        href: '/admin/customers',
        icon: 'customers',
        permission: 'customers:read',
        match: ['/admin/customers'],
        description: 'Segments and profiles'
      },
      {
        id: 'reviews',
        label: 'Reviews',
        href: '/admin/reviews',
        icon: 'reviews',
        permission: 'reviews:moderate',
        badge: 'pending-reviews',
        description: 'Moderation queue'
      }
    ]
  },
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      {
        id: 'notifications',
        label: 'Notifications',
        href: '/admin/notifications',
        icon: 'notifications',
        permission: 'dashboard:view',
        badge: 'unread',
        description: 'Alerts inbox'
      },
      {
        id: 'activity',
        label: 'Activity log',
        href: '/admin/activity',
        icon: 'activity',
        permission: 'dashboard:view',
        description: 'Audit trail'
      },
      {
        id: 'settings',
        label: 'Settings',
        href: '/admin/settings',
        icon: 'settings',
        permission: 'settings:write',
        description: 'Store preferences'
      },
      {
        id: 'help',
        label: 'Help & support',
        href: '/admin/help',
        icon: 'help',
        permission: 'dashboard:view',
        description: 'Guides and contact'
      }
    ]
  }
];

export const ADMIN_NAV_FLAT: AdminNavItem[] = ADMIN_NAV.flatMap((s) => s.items);

export function findNavItem(pathname: string): AdminNavItem | undefined {
  return ADMIN_NAV_FLAT.find(
    (item) =>
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`) ||
      item.match?.some((m) => pathname.startsWith(m))
  );
}

export function isNavItemActive(pathname: string, item: AdminNavItem): boolean {
  if (pathname === item.href) return true;
  if (pathname.startsWith(`${item.href}/`)) return true;
  return item.match?.some((m) => pathname.startsWith(m)) ?? false;
}
