/**
 * Domain model for the Chai & Co. merchant back-office.
 *
 * Everything here is plain data — no framework imports — so the modules can be
 * consumed by stores, analytics, tests and server components alike.
 *
 * All monetary values are integers in NPR (Nepalese Rupees), matching the
 * storefront's `formatPrice` convention.
 */

import type { TeaType } from '@/lib/products';

export type ISODate = string; // e.g. "2026-04-18"
export type ISODateTime = string; // e.g. "2026-04-18T09:31:00.000Z"

export type ID = string;

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type PaymentStatus = 'paid' | 'pending' | 'refunded' | 'failed';

export type PaymentMethod = 'card' | 'esewa' | 'khalti' | 'cod';

export type DeliveryOption = 'standard' | 'express' | 'kathmandu';

export type SalesChannel = 'online' | 'stockist' | 'wholesale' | 'market';

export type OrderLine = {
  id: ID;
  productId: ID;
  slug: string;
  name: string;
  accent: string;
  teaType: TeaType;
  sizeGrams: number;
  sizeLabel: string;
  unitPrice: number;
  qty: number;
  /** Allocated stock batch, used for traceability reporting. */
  batch?: string;
};

export type OrderShippingAddress = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  country: string;
};

export type OrderEvent = {
  id: ID;
  at: ISODateTime;
  /** Human label of the transition, e.g. "Marked shipped". */
  label: string;
  /** Who performed it. */
  actor: string;
  from?: OrderStatus;
  to?: OrderStatus;
};

export type Order = {
  id: ID; // CH######
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  customerId: ID;
  customerName: string;
  email: string;
  phone: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  deliveryOption: DeliveryOption;
  channel: SalesChannel;
  shippingAddress: OrderShippingAddress;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  promoCode?: string;
  note?: string;
  tags: string[];
  events: OrderEvent[];
  trackingNumber?: string;
  courier?: string;
};

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

export type CustomerSegment =
  | 'new'
  | 'returning'
  | 'loyal'
  | 'vip'
  | 'wholesale'
  | 'at-risk'
  | 'churned';

export type CustomerAddress = {
  id: ID;
  label: string;
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  country: string;
  isDefault: boolean;
};

export type CustomerPreference = {
  favouriteTeaType: TeaType | 'none';
  brewStrength: 'light' | 'medium' | 'strong';
  milkPreference: 'no-milk' | 'milk' | 'sometimes';
  marketingEmails: boolean;
  smsAlerts: boolean;
  giftWrapping: boolean;
};

export type Customer = {
  id: ID;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  district: string;
  country: string;
  createdAt: ISODateTime;
  segment: CustomerSegment;
  tags: string[];
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  lastOrderAt: ISODateTime | null;
  lifetimeValue: number;
  marketingOptIn: boolean;
  notes: string;
  addresses: CustomerAddress[];
  preference: CustomerPreference;
};

/* ------------------------------------------------------------------ */
/* Catalog / Inventory                                                 */
/* ------------------------------------------------------------------ */

export type InventoryBatch = {
  id: ID;
  lot: string;
  harvestedOn: ISODate;
  grams: number;
  remainingGrams: number;
  costPerGram: number;
};

export type InventoryItem = {
  /** `${productId}__${grams}` */
  key: string;
  productId: ID;
  slug: string;
  name: string;
  teaType: TeaType;
  accent: string;
  sizeGrams: number;
  sizeLabel: string;
  sku: string;
  onHand: number;
  reserved: number;
  reorderPoint: number;
  reorderQty: number;
  costPrice: number;
  retailPrice: number;
  warehouse: string;
  batches: InventoryBatch[];
  updatedAt: ISODateTime;
};

export type StockMovementReason =
  | 'restock'
  | 'sale'
  | 'return'
  | 'damage'
  | 'sampling'
  | 'adjustment'
  | 'transfer';

export type StockMovement = {
  id: ID;
  at: ISODateTime;
  productId: ID;
  sizeGrams: number;
  reason: StockMovementReason;
  /** Positive = inbound, negative = outbound. */
  delta: number;
  balanceAfter: number;
  actor: string;
  reference?: string;
};

export type ProductStatus = 'active' | 'draft' | 'archived';

export type CatalogueProduct = {
  id: ID;
  slug: string;
  name: string;
  teaType: TeaType;
  status: ProductStatus;
  tagline: string;
  accent: string;
  basePrice: number;
  costPrice: number;
  harvestMonth: string;
  elevationMeters: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  /** Merchant-authored content fields. */
  description: string;
  tastingNotes: string[];
  sizes: number[]; // grams available
  supplierId: ID;
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
};

/* ------------------------------------------------------------------ */
/* Suppliers / Warehouses                                              */
/* ------------------------------------------------------------------ */

export type Supplier = {
  id: ID;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  location: string;
  leadTimeDays: number;
  terms: string;
  active: boolean;
};

export type Warehouse = {
  id: ID;
  name: string;
  city: string;
  district: string;
  capacityGrams: number;
  active: boolean;
};

/* ------------------------------------------------------------------ */
/* Discounts                                                           */
/* ------------------------------------------------------------------ */

export type DiscountKind = 'percentage' | 'fixed' | 'free-shipping';

export type Discount = {
  id: ID;
  code: string;
  kind: DiscountKind;
  /** Percentage points for `percentage`, NPR for `fixed`, ignored for shipping. */
  value: number;
  description: string;
  active: boolean;
  usageCount: number;
  usageLimit: number | null;
  startsAt: ISODate;
  endsAt: ISODate;
  minSubtotal: number;
  appliesTo: 'all' | 'tea-type' | 'product';
  appliesToValue?: TeaType | ID;
  createdAt: ISODateTime;
};

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

export type ReviewStatus = 'pending' | 'published' | 'rejected';

export type ModerationReview = {
  id: ID;
  productId: ID;
  productName: string;
  author: string;
  location: string;
  stars: 1 | 2 | 3 | 4 | 5;
  title: string;
  body: string;
  createdAt: ISODateTime;
  status: ReviewStatus;
  helpfulCount: number;
  flagged: boolean;
  reply?: string;
};

/* ------------------------------------------------------------------ */
/* Notifications / Activity                                            */
/* ------------------------------------------------------------------ */

export type NotificationKind =
  | 'order'
  | 'low-stock'
  | 'review'
  | 'customer'
  | 'system'
  | 'payment'
  | 'shipping';

export type NotificationSeverity = 'info' | 'success' | 'warning' | 'critical';

export type AdminNotification = {
  id: ID;
  kind: NotificationKind;
  severity: NotificationSeverity;
  title: string;
  body: string;
  at: ISODateTime;
  read: boolean;
  href?: string;
  actor?: string;
};

export type ActivityKind =
  | 'order'
  | 'product'
  | 'inventory'
  | 'customer'
  | 'discount'
  | 'review'
  | 'auth'
  | 'settings';

export type ActivityEvent = {
  id: ID;
  kind: ActivityKind;
  action: string; // e.g. "created", "updated", "deleted"
  summary: string;
  actor: string;
  actorRole: AdminRole;
  at: ISODateTime;
  targetType: string;
  targetId?: ID;
  href?: string;
  metadata?: Record<string, string | number | boolean>;
};

/* ------------------------------------------------------------------ */
/* Auth / Team                                                         */
/* ------------------------------------------------------------------ */

export type AdminRole = 'owner' | 'manager' | 'fulfilment' | 'analyst';

export type Permission =
  | 'dashboard:view'
  | 'products:read'
  | 'products:write'
  | 'inventory:read'
  | 'inventory:write'
  | 'orders:read'
  | 'orders:write'
  | 'customers:read'
  | 'customers:write'
  | 'analytics:view'
  | 'reports:export'
  | 'discounts:read'
  | 'discounts:write'
  | 'reviews:moderate'
  | 'settings:write'
  | 'team:manage';

export type AdminUser = {
  id: ID;
  name: string;
  email: string;
  role: AdminRole;
  avatarInitials: string;
  title: string;
  lastActiveAt: ISODateTime;
};

/* ------------------------------------------------------------------ */
/* Aggregate dataset                                                   */
/* ------------------------------------------------------------------ */

export type AdminDataset = {
  version: number;
  generatedAt: ISODateTime;
  products: CatalogueProduct[];
  inventory: InventoryItem[];
  movements: StockMovement[];
  orders: Order[];
  customers: Customer[];
  suppliers: Supplier[];
  warehouses: Warehouse[];
  discounts: Discount[];
  reviews: ModerationReview[];
  notifications: AdminNotification[];
  activity: ActivityEvent[];
};
