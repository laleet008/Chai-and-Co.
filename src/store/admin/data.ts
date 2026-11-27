'use client';

/**
 * Central dataset repository for the merchant back-office.
 *
 * Holds the fiction merchant database in memory, exposes CRUD actions that
 * mirror a real API, and persists to `localStorage` (behind a try/catch so
 * Safari private mode cannot crash the app). The dataset is generated lazily
 * on the client to avoid SSR/CSR hydration mismatches, so consumers should
 * render a loading state until `initialized` is true.
 */

import { create } from 'zustand';
import { generateDataset, recomputeCustomer } from '@/lib/admin/seed';
import {
  ADMIN_DATASET_VERSION,
  ADMIN_STORAGE_KEY,
  ORDER_STATUS_META
} from '@/lib/admin/constants';
import { buildSku } from '@/lib/admin/format';
import type {
  ActivityEvent,
  AdminDataset,
  AdminNotification,
  CatalogueProduct,
  Customer,
  CustomerAddress,
  Discount,
  InventoryItem,
  ModerationReview,
  Order,
  OrderStatus,
  ProductStatus,
  StockMovementReason
} from '@/lib/admin/types';
import { toISODateTime } from '@/lib/admin/date';

export type AdminDataState = {
  dataset: AdminDataset | null;
  initialized: boolean;
  error: string | null;

  ensureInitialized: () => void;
  resetDataset: () => void;
  importDataset: (dataset: AdminDataset) => void;
  clearError: () => void;

  /* products */
  createProduct: (
    input: Partial<CatalogueProduct> & {
      name: string;
      teaType: CatalogueProduct['teaType'];
    }
  ) => CatalogueProduct;
  updateProduct: (id: string, patch: Partial<CatalogueProduct>) => void;
  setProductStatus: (id: string, status: ProductStatus) => void;
  toggleProductFeatured: (id: string) => void;
  deleteProduct: (id: string) => void;

  /* inventory */
  adjustStock: (
    key: string,
    delta: number,
    reason: StockMovementReason,
    options?: { actor?: string; reference?: string }
  ) => void;
  receiveStock: (key: string, qty: number, actor?: string) => void;
  setReorderPoint: (key: string, point: number) => void;

  /* orders */
  updateOrderStatus: (
    id: string,
    status: OrderStatus,
    actor?: string,
    note?: string
  ) => void;
  setOrderTracking: (
    id: string,
    trackingNumber: string,
    courier: string
  ) => void;
  addOrderNote: (id: string, note: string) => void;
  addOrderTag: (id: string, tag: string) => void;
  removeOrderTag: (id: string, tag: string) => void;
  refundOrder: (id: string, actor?: string) => void;

  /* customers */
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  addCustomerTag: (id: string, tag: string) => void;
  removeCustomerTag: (id: string, tag: string) => void;
  addCustomerAddress: (
    id: string,
    address: Omit<CustomerAddress, 'id'>
  ) => void;
  removeCustomerAddress: (id: string, addressId: string) => void;
  setDefaultAddress: (id: string, addressId: string) => void;

  /* discounts */
  createDiscount: (
    input: Omit<Discount, 'id' | 'createdAt' | 'usageCount'>
  ) => Discount;
  updateDiscount: (id: string, patch: Partial<Discount>) => void;
  toggleDiscount: (id: string) => void;
  deleteDiscount: (id: string) => void;

  /* reviews */
  moderateReview: (id: string, status: ModerationReview['status']) => void;
  replyToReview: (id: string, reply: string) => void;
  toggleReviewFlag: (id: string) => void;

  /* notifications */
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;

  /* activity */
  logActivity: (event: Omit<ActivityEvent, 'id' | 'at'>) => void;
};

function loadPersisted(): AdminDataset | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminDataset;
    if (!parsed || parsed.version !== ADMIN_DATASET_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persist(dataset: AdminDataset): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    /* quota / private mode — degrade gracefully */
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const ACTOR = 'You (merchant admin)';

export const useAdminData = create<AdminDataState>((set, get) => {
  /** Apply a producer to the dataset, then persist. */
  function mutate(producer: (dataset: AdminDataset) => AdminDataset): void {
    const current = get().dataset;
    if (!current) return;
    const next = producer(current);
    set({ dataset: next });
    persist(next);
  }

  function pushActivity(
    dataset: AdminDataset,
    event: Omit<ActivityEvent, 'id' | 'at'>
  ): AdminDataset {
    return {
      ...dataset,
      activity: [
        { id: uid('act'), at: toISODateTime(new Date()), ...event },
        ...dataset.activity
      ].slice(0, 400)
    };
  }

  function pushNotification(
    dataset: AdminDataset,
    notification: Omit<AdminNotification, 'id' | 'at' | 'read'>
  ): AdminDataset {
    return {
      ...dataset,
      notifications: [
        {
          id: uid('ntf'),
          at: toISODateTime(new Date()),
          read: false,
          ...notification
        },
        ...dataset.notifications
      ].slice(0, 120)
    };
  }

  return {
    dataset: null,
    initialized: false,
    error: null,

    ensureInitialized: () => {
      if (get().initialized) return;
      try {
        const persisted = loadPersisted();
        const dataset = persisted ?? generateDataset();
        if (!persisted) persist(dataset);
        set({ dataset, initialized: true, error: null });
      } catch (err) {
        set({
          error:
            err instanceof Error
              ? err.message
              : 'Failed to initialise the dataset.',
          initialized: true
        });
      }
    },

    resetDataset: () => {
      const fresh = generateDataset();
      persist(fresh);
      set({ dataset: fresh, initialized: true, error: null });
    },

    importDataset: (dataset) => {
      persist(dataset);
      set({ dataset, initialized: true, error: null });
    },

    clearError: () => set({ error: null }),

    /* -------------------------------------------------------------- */
    /* Products                                                        */
    /* -------------------------------------------------------------- */

    createProduct: (input) => {
      const now = toISODateTime(new Date());
      const product: CatalogueProduct = {
        id: uid('prd'),
        slug: (input.slug ?? input.name)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, ''),
        name: input.name,
        teaType: input.teaType,
        status: input.status ?? 'draft',
        tagline: input.tagline ?? '',
        accent: input.accent ?? '#B3541E',
        basePrice: input.basePrice ?? 1500,
        costPrice:
          input.costPrice ?? Math.round((input.basePrice ?? 1500) * 0.42),
        harvestMonth: input.harvestMonth ?? 'April',
        elevationMeters: input.elevationMeters ?? 1800,
        createdAt: now,
        updatedAt: now,
        description: input.description ?? '',
        tastingNotes: input.tastingNotes ?? [],
        sizes: input.sizes ?? [50, 100, 250],
        supplierId: input.supplierId ?? 'sup-ilam-estate',
        featured: input.featured ?? false,
        seoTitle: input.seoTitle ?? `${input.name} · Chai & Co.`,
        seoDescription: input.seoDescription ?? input.tagline ?? ''
      };

      mutate((dataset) => {
        const inventory: InventoryItem[] = product.sizes.map((grams) => {
          const multiplier = grams === 100 ? 1 : grams < 100 ? 0.55 : 2.3;
          const retail = Math.round(product.basePrice * multiplier);
          const cost = Math.round(product.costPrice * multiplier * 0.9);
          const label =
            grams === 50
              ? '50 g · sample'
              : grams === 100
                ? '100 g · tin'
                : `${grams} g · refill`;
          return {
            key: `${product.id}__${grams}`,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            teaType: product.teaType,
            accent: product.accent,
            sizeGrams: grams,
            sizeLabel: label,
            sku: buildSku(product.name, grams),
            onHand: 0,
            reserved: 0,
            reorderPoint: 15,
            reorderQty: 45,
            costPrice: cost,
            retailPrice: retail,
            warehouse: 'Kathmandu Depot',
            batches: [],
            updatedAt: now
          };
        });

        const withActivity = pushActivity(dataset, {
          kind: 'product',
          action: 'created',
          summary: `Created product ${product.name}.`,
          actor: ACTOR,
          actorRole: 'owner',
          targetType: 'product',
          targetId: product.id,
          href: `/admin/products/${product.id}`
        });

        return {
          ...withActivity,
          products: [product, ...withActivity.products],
          inventory: [...withActivity.inventory, ...inventory]
        };
      });

      return product;
    },

    updateProduct: (id, patch) => {
      mutate((dataset) => {
        const products = dataset.products.map((p) =>
          p.id === id
            ? { ...p, ...patch, updatedAt: toISODateTime(new Date()) }
            : p
        );
        const target = dataset.products.find((p) => p.id === id);
        const withActivity = pushActivity(
          { ...dataset, products },
          {
            kind: 'product',
            action: 'updated',
            summary: `Updated ${target?.name ?? id}.`,
            actor: ACTOR,
            actorRole: 'owner',
            targetType: 'product',
            targetId: id,
            href: `/admin/products/${id}`
          }
        );
        return withActivity;
      });
    },

    setProductStatus: (id, status) => {
      mutate((dataset) => {
        const target = dataset.products.find((p) => p.id === id);
        const products = dataset.products.map((p) =>
          p.id === id
            ? { ...p, status, updatedAt: toISODateTime(new Date()) }
            : p
        );
        return pushActivity(
          { ...dataset, products },
          {
            kind: 'product',
            action: 'status-changed',
            summary: `Set ${target?.name ?? id} to ${status}.`,
            actor: ACTOR,
            actorRole: 'owner',
            targetType: 'product',
            targetId: id,
            href: `/admin/products/${id}`
          }
        );
      });
    },

    toggleProductFeatured: (id) => {
      mutate((dataset) => ({
        ...dataset,
        products: dataset.products.map((p) =>
          p.id === id
            ? {
                ...p,
                featured: !p.featured,
                updatedAt: toISODateTime(new Date())
              }
            : p
        )
      }));
    },

    deleteProduct: (id) => {
      mutate((dataset) => {
        const target = dataset.products.find((p) => p.id === id);
        return pushActivity(
          {
            ...dataset,
            products: dataset.products.filter((p) => p.id !== id),
            inventory: dataset.inventory.filter((i) => i.productId !== id)
          },
          {
            kind: 'product',
            action: 'deleted',
            summary: `Deleted product ${target?.name ?? id}.`,
            actor: ACTOR,
            actorRole: 'owner',
            targetType: 'product',
            targetId: id
          }
        );
      });
    },

    /* -------------------------------------------------------------- */
    /* Inventory                                                       */
    /* -------------------------------------------------------------- */

    adjustStock: (key, delta, reason, options = {}) => {
      mutate((dataset) => {
        const item = dataset.inventory.find((i) => i.key === key);
        if (!item) return dataset;
        const nextOnHand = Math.max(0, item.onHand + delta);
        const movement = {
          id: uid('mv'),
          at: toISODateTime(new Date()),
          productId: item.productId,
          sizeGrams: item.sizeGrams,
          reason,
          delta,
          balanceAfter: nextOnHand,
          actor: options.actor ?? ACTOR,
          reference: options.reference
        };
        const inventory = dataset.inventory.map((i) =>
          i.key === key
            ? { ...i, onHand: nextOnHand, updatedAt: toISODateTime(new Date()) }
            : i
        );
        const withActivity = pushActivity(
          {
            ...dataset,
            inventory,
            movements: [movement, ...dataset.movements].slice(0, 500)
          },
          {
            kind: 'inventory',
            action: 'adjusted',
            summary: `${delta >= 0 ? 'Added' : 'Removed'} ${Math.abs(delta)} × ${item.name} ${item.sizeGrams} g (${reason}).`,
            actor: ACTOR,
            actorRole: 'fulfilment',
            targetType: 'inventory',
            targetId: item.productId,
            href: '/admin/inventory'
          }
        );

        if (nextOnHand === 0) {
          return pushNotification(withActivity, {
            kind: 'low-stock',
            severity: 'critical',
            title: `${item.name} · ${item.sizeGrams} g is out of stock`,
            body: 'Create a restock order to keep fulfilment moving.',
            href: '/admin/inventory'
          });
        }
        if (nextOnHand <= item.reorderPoint && delta < 0) {
          return pushNotification(withActivity, {
            kind: 'low-stock',
            severity: 'warning',
            title: `${item.name} · ${item.sizeGrams} g is low`,
            body: `${nextOnHand} units remain against a reorder point of ${item.reorderPoint}.`,
            href: '/admin/inventory'
          });
        }
        return withActivity;
      });
    },

    receiveStock: (key, qty, actor) => {
      get().adjustStock(key, qty, 'restock', { actor });
    },

    setReorderPoint: (key, point) => {
      mutate((dataset) => ({
        ...dataset,
        inventory: dataset.inventory.map((i) =>
          i.key === key ? { ...i, reorderPoint: Math.max(0, point) } : i
        )
      }));
    },

    /* -------------------------------------------------------------- */
    /* Orders                                                          */
    /* -------------------------------------------------------------- */

    updateOrderStatus: (id, status, actor = ACTOR, note) => {
      mutate((dataset) => {
        const order = dataset.orders.find((o) => o.id === id);
        if (!order) return dataset;
        const now = toISODateTime(new Date());
        const event = {
          id: uid('ev'),
          at: now,
          label:
            note ?? `Marked ${ORDER_STATUS_META[status].label.toLowerCase()}`,
          actor,
          from: order.status,
          to: status
        };
        const orders = dataset.orders.map((o) =>
          o.id === id
            ? {
                ...o,
                status,
                updatedAt: now,
                events: [...o.events, event],
                paymentStatus:
                  status === 'refunded'
                    ? ('refunded' as const)
                    : status === 'delivered' && o.paymentMethod === 'cod'
                      ? ('paid' as const)
                      : o.paymentStatus
              }
            : o
        );
        const withActivity = pushActivity(
          { ...dataset, orders },
          {
            kind: 'order',
            action: 'status-changed',
            summary: `Order ${id} → ${ORDER_STATUS_META[status].label}.`,
            actor,
            actorRole: 'fulfilment',
            targetType: 'order',
            targetId: id,
            href: `/admin/orders/${id}`
          }
        );
        return withActivity;
      });
    },

    setOrderTracking: (id, trackingNumber, courier) => {
      mutate((dataset) => ({
        ...dataset,
        orders: dataset.orders.map((o) =>
          o.id === id
            ? {
                ...o,
                trackingNumber,
                courier,
                updatedAt: toISODateTime(new Date())
              }
            : o
        )
      }));
    },

    addOrderNote: (id, note) => {
      mutate((dataset) => ({
        ...dataset,
        orders: dataset.orders.map((o) => (o.id === id ? { ...o, note } : o))
      }));
    },

    addOrderTag: (id, tag) => {
      mutate((dataset) => ({
        ...dataset,
        orders: dataset.orders.map((o) =>
          o.id === id && !o.tags.includes(tag)
            ? { ...o, tags: [...o.tags, tag] }
            : o
        )
      }));
    },

    removeOrderTag: (id, tag) => {
      mutate((dataset) => ({
        ...dataset,
        orders: dataset.orders.map((o) =>
          o.id === id ? { ...o, tags: o.tags.filter((t) => t !== tag) } : o
        )
      }));
    },

    refundOrder: (id, actor = ACTOR) => {
      get().updateOrderStatus(id, 'refunded', actor, 'Refund issued');
    },

    /* -------------------------------------------------------------- */
    /* Customers                                                       */
    /* -------------------------------------------------------------- */

    updateCustomer: (id, patch) => {
      mutate((dataset) => ({
        ...dataset,
        customers: dataset.customers.map((c) =>
          c.id === id ? { ...c, ...patch } : c
        )
      }));
    },

    addCustomerTag: (id, tag) => {
      mutate((dataset) => ({
        ...dataset,
        customers: dataset.customers.map((c) =>
          c.id === id && !c.tags.includes(tag)
            ? { ...c, tags: [...c.tags, tag] }
            : c
        )
      }));
    },

    removeCustomerTag: (id, tag) => {
      mutate((dataset) => ({
        ...dataset,
        customers: dataset.customers.map((c) =>
          c.id === id ? { ...c, tags: c.tags.filter((t) => t !== tag) } : c
        )
      }));
    },

    addCustomerAddress: (id, address) => {
      mutate((dataset) => ({
        ...dataset,
        customers: dataset.customers.map((c) => {
          if (c.id !== id) return c;
          const newAddress: CustomerAddress = { ...address, id: uid('addr') };
          const addresses = address.isDefault
            ? [
                ...c.addresses.map((a) => ({ ...a, isDefault: false })),
                newAddress
              ]
            : [...c.addresses, newAddress];
          return { ...c, addresses };
        })
      }));
    },

    removeCustomerAddress: (id, addressId) => {
      mutate((dataset) => ({
        ...dataset,
        customers: dataset.customers.map((c) =>
          c.id === id
            ? { ...c, addresses: c.addresses.filter((a) => a.id !== addressId) }
            : c
        )
      }));
    },

    setDefaultAddress: (id, addressId) => {
      mutate((dataset) => ({
        ...dataset,
        customers: dataset.customers.map((c) =>
          c.id === id
            ? {
                ...c,
                addresses: c.addresses.map((a) => ({
                  ...a,
                  isDefault: a.id === addressId
                }))
              }
            : c
        )
      }));
    },

    /* -------------------------------------------------------------- */
    /* Discounts                                                       */
    /* -------------------------------------------------------------- */

    createDiscount: (input) => {
      const discount: Discount = {
        ...input,
        id: uid('disc'),
        usageCount: 0,
        createdAt: toISODateTime(new Date())
      };
      mutate((dataset) =>
        pushActivity(
          { ...dataset, discounts: [discount, ...dataset.discounts] },
          {
            kind: 'discount',
            action: 'created',
            summary: `Created campaign code ${discount.code}.`,
            actor: ACTOR,
            actorRole: 'owner',
            targetType: 'discount',
            targetId: discount.id,
            href: '/admin/discounts'
          }
        )
      );
      return discount;
    },

    updateDiscount: (id, patch) => {
      mutate((dataset) => ({
        ...dataset,
        discounts: dataset.discounts.map((d) =>
          d.id === id ? { ...d, ...patch } : d
        )
      }));
    },

    toggleDiscount: (id) => {
      mutate((dataset) => ({
        ...dataset,
        discounts: dataset.discounts.map((d) =>
          d.id === id ? { ...d, active: !d.active } : d
        )
      }));
    },

    deleteDiscount: (id) => {
      mutate((dataset) => ({
        ...dataset,
        discounts: dataset.discounts.filter((d) => d.id !== id)
      }));
    },

    /* -------------------------------------------------------------- */
    /* Reviews                                                         */
    /* -------------------------------------------------------------- */

    moderateReview: (id, status) => {
      mutate((dataset) =>
        pushActivity(
          {
            ...dataset,
            reviews: dataset.reviews.map((r) =>
              r.id === id ? { ...r, status } : r
            )
          },
          {
            kind: 'review',
            action: 'moderated',
            summary: `${status === 'published' ? 'Published' : status === 'rejected' ? 'Rejected' : 'Re-opened'} a review.`,
            actor: ACTOR,
            actorRole: 'manager',
            targetType: 'review',
            targetId: id,
            href: '/admin/reviews'
          }
        )
      );
    },

    replyToReview: (id, reply) => {
      mutate((dataset) => ({
        ...dataset,
        reviews: dataset.reviews.map((r) => (r.id === id ? { ...r, reply } : r))
      }));
    },

    toggleReviewFlag: (id) => {
      mutate((dataset) => ({
        ...dataset,
        reviews: dataset.reviews.map((r) =>
          r.id === id ? { ...r, flagged: !r.flagged } : r
        )
      }));
    },

    /* -------------------------------------------------------------- */
    /* Notifications                                                   */
    /* -------------------------------------------------------------- */

    markNotificationRead: (id) => {
      mutate((dataset) => ({
        ...dataset,
        notifications: dataset.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        )
      }));
    },

    markAllNotificationsRead: () => {
      mutate((dataset) => ({
        ...dataset,
        notifications: dataset.notifications.map((n) => ({ ...n, read: true }))
      }));
    },

    dismissNotification: (id) => {
      mutate((dataset) => ({
        ...dataset,
        notifications: dataset.notifications.filter((n) => n.id !== id)
      }));
    },

    /* -------------------------------------------------------------- */
    /* Activity                                                        */
    /* -------------------------------------------------------------- */

    logActivity: (event) => {
      mutate((dataset) => pushActivity(dataset, event));
    }
  };
});

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

export function selectOrder(id: string) {
  return (state: AdminDataState): Order | undefined =>
    state.dataset?.orders.find((o) => o.id === id);
}

export function selectCustomer(id: string) {
  return (state: AdminDataState): Customer | undefined =>
    state.dataset?.customers.find((c) => c.id === id);
}

export function selectProduct(id: string) {
  return (state: AdminDataState): CatalogueProduct | undefined =>
    state.dataset?.products.find((p) => p.id === id);
}

export function selectInventoryItem(key: string) {
  return (state: AdminDataState): InventoryItem | undefined =>
    state.dataset?.inventory.find((i) => i.key === key);
}

export function selectUnreadCount(state: AdminDataState): number {
  if (!state.dataset) return 0;
  return state.dataset.notifications.filter((n) => !n.read).length;
}

/** Recompute customer aggregates from the order book — used after imports. */
export function recomputeAllCustomers(state: AdminDataState): void {
  const dataset = state.dataset;
  if (!dataset) return;
  const customers = dataset.customers.map((c) =>
    recomputeCustomer(c, dataset.orders)
  );
  state.importDataset({ ...dataset, customers });
}
