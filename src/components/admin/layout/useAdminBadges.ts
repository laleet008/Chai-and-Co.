'use client';

/**
 * Live counts for the sidebar badges. Derived from the dataset store so the
 * console always reflects the current fulfilment / moderation backlog.
 */

import { useAdminData } from '@/store/admin/data';
import type { AdminNavBadge } from './AdminNav';

export type AdminBadges = Record<AdminNavBadge, number>;

const EMPTY: AdminBadges = {
  'pending-orders': 0,
  'low-stock': 0,
  'pending-reviews': 0,
  unread: 0
};

export function useAdminBadges(): AdminBadges {
  const dataset = useAdminData((s) => s.dataset);
  if (!dataset) return EMPTY;

  const pendingOrders = dataset.orders.filter(
    (o) => o.status === 'pending' || o.status === 'confirmed'
  ).length;

  const lowStock = dataset.inventory.filter(
    (i) => i.onHand <= i.reorderPoint
  ).length;

  const pendingReviews = dataset.reviews.filter(
    (r) => r.status === 'pending'
  ).length;

  const unread = dataset.notifications.filter((n) => !n.read).length;

  return {
    'pending-orders': pendingOrders,
    'low-stock': lowStock,
    'pending-reviews': pendingReviews,
    unread
  };
}
