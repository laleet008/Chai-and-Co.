/**
 * Cross-entity search powering the command palette (⌘K) and the top-bar
 * search box. Supports free text plus field-scoped tokens such as
 * `status:shipped`, `tag:vip`, `district:Ilam` and `type:black`.
 */

import type {
  AdminDataset,
  CatalogueProduct,
  Customer,
  Discount,
  InventoryItem,
  Order,
  ModerationReview
} from './types';
import { matchesQuery } from './filters';

export type SearchEntityType =
  | 'order'
  | 'customer'
  | 'product'
  | 'inventory'
  | 'discount'
  | 'review'
  | 'page';

export type SearchResult = {
  id: string;
  type: SearchEntityType;
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  accent?: string;
  keywords: string;
};

export type ParsedQuery = {
  text: string;
  filters: Record<string, string>;
};

/** Split "dash archived status:draft" into text + scoped filters. */
export function parseQuery(input: string): ParsedQuery {
  const tokens = input.trim().split(/\s+/).filter(Boolean);
  const filters: Record<string, string> = {};
  const textParts: string[] = [];
  for (const token of tokens) {
    const m = token.match(/^([a-z]+):(.+)$/i);
    if (m) {
      filters[m[1]!.toLowerCase()] = m[2]!;
    } else {
      textParts.push(token);
    }
  }
  return { text: textParts.join(' '), filters };
}

const STATIC_PAGES: SearchResult[] = [
  {
    id: 'p-dashboard',
    type: 'page',
    title: 'Dashboard',
    subtitle: 'Daily overview',
    href: '/admin/dashboard',
    keywords: 'home overview kpi metrics'
  },
  {
    id: 'p-orders',
    type: 'page',
    title: 'Orders',
    subtitle: 'Fulfilment queue',
    href: '/admin/orders',
    keywords: 'orders fulfilment shipping'
  },
  {
    id: 'p-products',
    type: 'page',
    title: 'Products',
    subtitle: 'Catalogue',
    href: '/admin/products',
    keywords: 'products catalogue teas'
  },
  {
    id: 'p-inventory',
    type: 'page',
    title: 'Inventory',
    subtitle: 'Stock levels',
    href: '/admin/inventory',
    keywords: 'inventory stock warehouse'
  },
  {
    id: 'p-customers',
    type: 'page',
    title: 'Customers',
    subtitle: 'People & segments',
    href: '/admin/customers',
    keywords: 'customers people segments'
  },
  {
    id: 'p-analytics',
    type: 'page',
    title: 'Analytics',
    subtitle: 'Sales performance',
    href: '/admin/analytics',
    keywords: 'analytics sales performance charts'
  },
  {
    id: 'p-reports',
    type: 'page',
    title: 'Reports',
    subtitle: 'Exports & summaries',
    href: '/admin/reports',
    keywords: 'reports exports csv'
  },
  {
    id: 'p-discounts',
    type: 'page',
    title: 'Discounts',
    subtitle: 'Campaigns & codes',
    href: '/admin/discounts',
    keywords: 'discounts promo codes campaigns'
  },
  {
    id: 'p-reviews',
    type: 'page',
    title: 'Reviews',
    subtitle: 'Moderation',
    href: '/admin/reviews',
    keywords: 'reviews ratings moderation'
  },
  {
    id: 'p-notifications',
    type: 'page',
    title: 'Notifications',
    subtitle: 'Alerts',
    href: '/admin/notifications',
    keywords: 'notifications alerts inbox'
  },
  {
    id: 'p-activity',
    type: 'page',
    title: 'Activity log',
    subtitle: 'Audit trail',
    href: '/admin/activity',
    keywords: 'activity audit log history'
  },
  {
    id: 'p-settings',
    type: 'page',
    title: 'Settings',
    subtitle: 'Store preferences',
    href: '/admin/settings',
    keywords: 'settings preferences config'
  },
  {
    id: 'p-profile',
    type: 'page',
    title: 'Profile',
    subtitle: 'Your account',
    href: '/admin/profile',
    keywords: 'profile account me'
  },
  {
    id: 'p-help',
    type: 'page',
    title: 'Help & support',
    subtitle: 'Guides & contact',
    href: '/admin/help',
    keywords: 'help support docs guide'
  }
];

export function searchOrder(order: Order, query: ParsedQuery): boolean {
  const { text, filters } = query;
  if (filters.status && order.status !== filters.status) return false;
  if (filters.channel && order.channel !== filters.channel) return false;
  if (filters.method && order.paymentMethod !== filters.method) return false;
  if (filters.tag && !order.tags.includes(filters.tag)) return false;
  if (
    !matchesQuery(
      text,
      order.id,
      order.customerName,
      order.email,
      order.trackingNumber,
      order.promoCode,
      order.lines.map((l) => l.name).join(' ')
    )
  ) {
    return false;
  }
  return true;
}

export function orderToResult(order: Order): SearchResult {
  return {
    id: order.id,
    type: 'order',
    title: order.id,
    subtitle: `${order.customerName} · ${order.lines.length} line${order.lines.length === 1 ? '' : 's'}`,
    href: `/admin/orders/${order.id}`,
    badge: order.status,
    keywords: `${order.customerName} ${order.email} ${order.status}`
  };
}

export function customerToResult(customer: Customer): SearchResult {
  return {
    id: customer.id,
    type: 'customer',
    title: customer.fullName,
    subtitle: `${customer.email} · ${customer.city}`,
    href: `/admin/customers/${customer.id}`,
    badge: customer.segment,
    keywords: `${customer.email} ${customer.city} ${customer.district} ${customer.segment} ${customer.tags.join(' ')}`
  };
}

export function productToResult(product: CatalogueProduct): SearchResult {
  return {
    id: product.id,
    type: 'product',
    title: product.name,
    subtitle: `${product.teaType} · ${product.tagline}`,
    href: `/admin/products/${product.id}`,
    badge: product.status,
    accent: product.accent,
    keywords: `${product.name} ${product.teaType} ${product.tastingNotes.join(' ')}`
  };
}

export function inventoryToResult(item: InventoryItem): SearchResult {
  return {
    id: item.key,
    type: 'inventory',
    title: `${item.name} · ${item.sizeGrams} g`,
    subtitle: `${item.onHand} on hand · ${item.sku}`,
    href: `/admin/inventory?focus=${encodeURIComponent(item.key)}`,
    badge:
      item.onHand === 0
        ? 'out'
        : item.onHand <= item.reorderPoint
          ? 'low'
          : 'ok',
    accent: item.accent,
    keywords: `${item.name} ${item.sku} ${item.warehouse}`
  };
}

export function discountToResult(discount: Discount): SearchResult {
  return {
    id: discount.id,
    type: 'discount',
    title: discount.code,
    subtitle: discount.description,
    href: '/admin/discounts',
    badge: discount.active ? 'active' : 'inactive',
    keywords: `${discount.code} ${discount.kind} ${discount.description}`
  };
}

export function reviewToResult(review: ModerationReview): SearchResult {
  return {
    id: review.id,
    type: 'review',
    title: `${review.stars}★ ${review.title}`,
    subtitle: `${review.author} on ${review.productName}`,
    href: '/admin/reviews',
    badge: review.status,
    keywords: `${review.author} ${review.productName} ${review.title} ${review.body}`
  };
}

export type SearchOptions = {
  limitPerType?: number;
  includePages?: boolean;
};

export function searchDataset(
  dataset: AdminDataset,
  input: string,
  options: SearchOptions = {}
): SearchResult[] {
  const { limitPerType = 5, includePages = true } = options;
  const query = parseQuery(input);
  if (!query.text && Object.keys(query.filters).length === 0) return [];
  if (query.text.length < 1 && Object.keys(query.filters).length === 0)
    return [];

  const results: SearchResult[] = [];

  const orders = dataset.orders
    .filter((o) => searchOrder(o, query))
    .slice(0, limitPerType);
  results.push(...orders.map(orderToResult));

  const customers = dataset.customers
    .filter((c) => {
      if (query.filters.segment && c.segment !== query.filters.segment)
        return false;
      if (
        query.filters.district &&
        !c.district.toLowerCase().includes(query.filters.district.toLowerCase())
      )
        return false;
      if (query.filters.tag && !c.tags.includes(query.filters.tag))
        return false;
      return matchesQuery(
        query.text,
        c.fullName,
        c.email,
        c.city,
        c.district,
        c.phone,
        c.tags.join(' ')
      );
    })
    .slice(0, limitPerType);
  results.push(...customers.map(customerToResult));

  const products = dataset.products
    .filter((p) => {
      if (query.filters.status && p.status !== query.filters.status)
        return false;
      if (query.filters.type && p.teaType !== query.filters.type) return false;
      return matchesQuery(
        query.text,
        p.name,
        p.teaType,
        p.tagline,
        p.description
      );
    })
    .slice(0, limitPerType);
  results.push(...products.map(productToResult));

  const inventory = dataset.inventory
    .filter((i) =>
      matchesQuery(query.text, i.name, i.sku, i.warehouse, i.sizeLabel)
    )
    .slice(0, limitPerType);
  results.push(...inventory.map(inventoryToResult));

  const discounts = dataset.discounts
    .filter((d) => matchesQuery(query.text, d.code, d.description, d.kind))
    .slice(0, limitPerType);
  results.push(...discounts.map(discountToResult));

  const reviews = dataset.reviews
    .filter((r) =>
      matchesQuery(query.text, r.author, r.productName, r.title, r.body)
    )
    .slice(0, limitPerType);
  results.push(...reviews.map(reviewToResult));

  if (includePages) {
    results.push(
      ...STATIC_PAGES.filter((p) =>
        matchesQuery(query.text, p.title, p.subtitle, p.keywords)
      )
    );
  }

  return results;
}

export function groupResults(
  results: SearchResult[]
): Record<SearchEntityType, SearchResult[]> {
  const groups = {
    order: [] as SearchResult[],
    customer: [] as SearchResult[],
    product: [] as SearchResult[],
    inventory: [] as SearchResult[],
    discount: [] as SearchResult[],
    review: [] as SearchResult[],
    page: [] as SearchResult[]
  };
  for (const r of results) groups[r.type].push(r);
  return groups;
}

export const SEARCH_TYPE_LABELS: Record<SearchEntityType, string> = {
  order: 'Orders',
  customer: 'Customers',
  product: 'Products',
  inventory: 'Inventory',
  discount: 'Discounts',
  review: 'Reviews',
  page: 'Pages'
};

export function highlightSegments(
  text: string,
  query: string
): { text: string; match: boolean }[] {
  const q = query.trim();
  if (!q) return [{ text, match: false }];
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  const out: { text: string; match: boolean }[] = [];
  let idx = 0;
  while (idx < text.length) {
    const found = lower.indexOf(needle, idx);
    if (found === -1) {
      out.push({ text: text.slice(idx), match: false });
      break;
    }
    if (found > idx) out.push({ text: text.slice(idx, found), match: false });
    out.push({ text: text.slice(found, found + needle.length), match: true });
    idx = found + needle.length;
  }
  return out;
}
