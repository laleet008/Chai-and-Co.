import type {
  ActivityKind,
  AdminDataset,
  CustomerSegment,
  DeliveryOption,
  DiscountKind,
  NotificationKind,
  NotificationSeverity,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  SalesChannel,
  StockMovementReason,
} from './types';

export const ADMIN_DATASET_VERSION = 1;

export const ADMIN_STORAGE_KEY = 'chai-and-co-admin-dataset';
export const ADMIN_AUTH_KEY = 'chai-and-co-admin-auth';
export const ADMIN_PREFS_KEY = 'chai-and-co-admin-prefs';

export const ADMIN_CURRENCY = 'NPR';

/** Palette drawn from the storefront tokens so the back-office stays on-brand. */
export const ADMIN_ACCENTS = {
  ink: '#1A1714',
  paper: '#F4F0E8',
  clay: '#B3541E',
  gold: '#C9A227',
  jade: '#4F6F52',
  mist: '#C7CBC4',
  night: '#221D18',
  plum: '#7A3B52',
  indigo: '#3B4E7A',
  rust: '#A6461F',
  moss: '#5E7043',
} as const;

export type AccentKey = keyof typeof ADMIN_ACCENTS;

/* ------------------------------------------------------------------ */
/* Chart palette                                                       */
/* ------------------------------------------------------------------ */

export const CHART_SERIES_COLORS = [
  ADMIN_ACCENTS.clay,
  ADMIN_ACCENTS.jade,
  ADMIN_ACCENTS.gold,
  ADMIN_ACCENTS.indigo,
  ADMIN_ACCENTS.plum,
  ADMIN_ACCENTS.rust,
  ADMIN_ACCENTS.moss,
  ADMIN_ACCENTS.mist,
] as const;

export const TEA_TYPE_COLORS: Record<string, string> = {
  black: ADMIN_ACCENTS.clay,
  green: ADMIN_ACCENTS.jade,
  white: ADMIN_ACCENTS.gold,
  oolong: ADMIN_ACCENTS.indigo,
};

/* ------------------------------------------------------------------ */
/* Order status metadata                                               */
/* ------------------------------------------------------------------ */

export type StatusMeta = {
  label: string;
  tone: 'neutral' | 'info' | 'progress' | 'success' | 'warning' | 'danger';
  /** Ordered pipeline for the fulfilment board. */
  order: number;
  description: string;
};

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  pending: {
    label: 'Pending',
    tone: 'warning',
    order: 0,
    description: 'Payment not yet captured. Awaiting confirmation.',
  },
  confirmed: {
    label: 'Confirmed',
    tone: 'info',
    order: 1,
    description: 'Payment captured and order accepted into fulfilment.',
  },
  packed: {
    label: 'Packed',
    tone: 'progress',
    order: 2,
    description: 'Tins picked, packed and awaiting courier pickup.',
  },
  shipped: {
    label: 'Shipped',
    tone: 'progress',
    order: 3,
    description: 'Handed to courier and moving to the customer.',
  },
  delivered: {
    label: 'Delivered',
    tone: 'success',
    order: 4,
    description: 'Signed for by the customer.',
  },
  cancelled: {
    label: 'Cancelled',
    tone: 'neutral',
    order: 5,
    description: 'Cancelled before fulfilment completed.',
  },
  refunded: {
    label: 'Refunded',
    tone: 'danger',
    order: 6,
    description: 'Returned and refunded in full or part.',
  },
};

export const FULFILMENT_PIPELINE: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
];

export const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

/** Legal forward transitions for the order status workflow. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: ['refunded'],
  refunded: [],
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; tone: StatusMeta['tone'] }
> = {
  paid: { label: 'Paid', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  refunded: { label: 'Refunded', tone: 'danger' },
  failed: { label: 'Failed', tone: 'danger' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: 'Card',
  esewa: 'eSewa',
  khalti: 'Khalti',
  cod: 'Cash on delivery',
};

export const DELIVERY_OPTION_LABELS: Record<DeliveryOption, string> = {
  standard: 'Standard · 3–5 days',
  express: 'Express · 1–2 days',
  kathmandu: 'Kathmandu same-day',
};

export const SALES_CHANNEL_LABELS: Record<SalesChannel, string> = {
  online: 'Online store',
  stockist: 'Stockist',
  wholesale: 'Wholesale',
  market: 'Farmers market',
};

/* ------------------------------------------------------------------ */
/* Customer segment metadata                                           */
/* ------------------------------------------------------------------ */

export const CUSTOMER_SEGMENT_META: Record<
  CustomerSegment,
  { label: string; tone: StatusMeta['tone']; description: string }
> = {
  new: {
    label: 'New',
    tone: 'info',
    description: 'First order within the last 30 days.',
  },
  returning: {
    label: 'Returning',
    tone: 'neutral',
    description: 'Two to four lifetime orders.',
  },
  loyal: {
    label: 'Loyal',
    tone: 'progress',
    description: 'Five or more orders and active within 90 days.',
  },
  vip: {
    label: 'VIP',
    tone: 'success',
    description: 'Top 10% by lifetime value.',
  },
  wholesale: {
    label: 'Wholesale',
    tone: 'progress',
    description: 'Buys by the case for resale.',
  },
  'at-risk': {
    label: 'At risk',
    tone: 'warning',
    description: 'No order in the last 180 days.',
  },
  churned: {
    label: 'Churned',
    tone: 'danger',
    description: 'No order in the last 365 days.',
  },
};

/* ------------------------------------------------------------------ */
/* Misc metadata                                                       */
/* ------------------------------------------------------------------ */

export const PRODUCT_STATUS_META: Record<
  ProductStatus,
  { label: string; tone: StatusMeta['tone'] }
> = {
  active: { label: 'Active', tone: 'success' },
  draft: { label: 'Draft', tone: 'neutral' },
  archived: { label: 'Archived', tone: 'warning' },
};

export const DISCOUNT_KIND_META: Record<
  DiscountKind,
  { label: string; description: string }
> = {
  percentage: { label: 'Percentage off', description: 'Reduces the order subtotal by a %.' },
  fixed: { label: 'Fixed amount off', description: 'Subtracts a flat NPR amount.' },
  'free-shipping': { label: 'Free shipping', description: 'Waives the delivery charge.' },
};

export const STOCK_MOVEMENT_META: Record<
  StockMovementReason,
  { label: string; tone: StatusMeta['tone'] }
> = {
  restock: { label: 'Restock', tone: 'success' },
  sale: { label: 'Sale', tone: 'info' },
  return: { label: 'Return', tone: 'progress' },
  damage: { label: 'Damage', tone: 'danger' },
  sampling: { label: 'Sampling', tone: 'neutral' },
  adjustment: { label: 'Adjustment', tone: 'warning' },
  transfer: { label: 'Transfer', tone: 'neutral' },
};

export const NOTIFICATION_KIND_META: Record<
  NotificationKind,
  { label: string; tone: StatusMeta['tone'] }
> = {
  order: { label: 'Order', tone: 'info' },
  'low-stock': { label: 'Inventory', tone: 'warning' },
  review: { label: 'Review', tone: 'progress' },
  customer: { label: 'Customer', tone: 'neutral' },
  system: { label: 'System', tone: 'neutral' },
  payment: { label: 'Payment', tone: 'success' },
  shipping: { label: 'Shipping', tone: 'progress' },
};

export const SEVERITY_TONE: Record<NotificationSeverity, StatusMeta['tone']> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  critical: 'danger',
};

export const ACTIVITY_KIND_META: Record<
  ActivityKind,
  { label: string; tone: StatusMeta['tone'] }
> = {
  order: { label: 'Order', tone: 'info' },
  product: { label: 'Product', tone: 'progress' },
  inventory: { label: 'Inventory', tone: 'warning' },
  customer: { label: 'Customer', tone: 'neutral' },
  discount: { label: 'Discount', tone: 'success' },
  review: { label: 'Review', tone: 'progress' },
  auth: { label: 'Access', tone: 'neutral' },
  settings: { label: 'Settings', tone: 'neutral' },
};

export const WAREHOUSE_NAMES = [
  'Kathmandu Depot',
  'Ilam Estate Barn',
  'Biratnagar Hub',
] as const;

export const COURIERS = [
  'Nepal Courier Co.',
  'Aramex Nepal',
  'Pathao Logistics',
  'DHL Express NP',
] as const;

/** Seed defaults used across settings + reports. */
export const DEFAULT_TARGETS = {
  monthlyRevenue: 1_800_000,
  monthlyOrders: 420,
  averageOrderValue: 4_200,
  conversionRate: 3.4,
  freeShippingThreshold: 3000,
} as const;

export const EMPTY_DATASET_TEMPLATE = {
  version: ADMIN_DATASET_VERSION,
} as unknown as Pick<AdminDataset, 'version'>;
