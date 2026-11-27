/**
 * Shared filtering / sorting / export helpers for the order book.
 *
 * The orders list page (fulfilment queue) and the order detail page both need
 * the same predicates, so they live here as pure functions and can be unit
 * tested in isolation.
 */

import {
  DELIVERY_OPTION_LABELS,
  FULFILMENT_PIPELINE,
  ORDER_STATUS_META,
  ORDER_TRANSITIONS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  SALES_CHANNEL_LABELS
} from '@/lib/admin/constants';
import { inRange, type DateRange } from '@/lib/admin/date';
import { matchesQuery } from '@/lib/admin/filters';
import type { CsvColumn } from '@/lib/admin/csv';
import type {
  DeliveryOption,
  Order,
  OrderStatus,
  PaymentMethod,
  SalesChannel
} from '@/lib/admin/types';

export type OrderFilterState = {
  /** Multi-select status filter (empty = all). */
  statuses: OrderStatus[];
  channel: SalesChannel | 'all';
  payment: PaymentMethod | 'all';
  delivery: DeliveryOption | 'all';
};

export const DEFAULT_ORDER_FILTERS: OrderFilterState = {
  statuses: [],
  channel: 'all',
  payment: 'all',
  delivery: 'all'
};

export type OrderSortKey =
  | 'id'
  | 'createdAt'
  | 'customer'
  | 'items'
  | 'total'
  | 'payment'
  | 'channel'
  | 'delivery'
  | 'status';

/** Total number of physical tins on an order. */
export function itemCount(order: Order): number {
  return order.lines.reduce((n, line) => n + line.qty, 0);
}

/** Free-text match across order id, customer, tracking, promo and line names. */
export function orderMatchesSearch(order: Order, query: string): boolean {
  if (query.trim().length === 0) return true;
  return matchesQuery(
    query,
    order.id,
    order.customerName,
    order.email,
    order.trackingNumber,
    order.promoCode,
    order.courier,
    order.shippingAddress.city,
    order.shippingAddress.district,
    ...order.lines.map((line) => line.name)
  );
}

export const orderSortAccessors: Record<OrderSortKey, (order: Order) => unknown> = {
  id: (order) => order.id,
  createdAt: (order) => order.createdAt,
  customer: (order) => order.customerName,
  items: (order) => itemCount(order),
  total: (order) => order.total,
  payment: (order) => order.paymentMethod,
  channel: (order) => order.channel,
  delivery: (order) => order.deliveryOption,
  status: (order) => ORDER_STATUS_META[order.status].order
};

export type FilterOrdersOptions = {
  query: string;
  filters: OrderFilterState;
  range: DateRange | null;
  /**
   * Skip the status predicate — used to compute the status summary strip so
   * each status chip still shows its own count while a status is selected.
   */
  ignoreStatus?: boolean;
};

export function filterOrders(
  orders: Order[],
  { query, filters, range, ignoreStatus = false }: FilterOrdersOptions
): Order[] {
  return orders.filter((order) => {
    if (!orderMatchesSearch(order, query)) return false;
    if (range && !inRange(order.createdAt, range)) return false;
    if (filters.channel !== 'all' && order.channel !== filters.channel) return false;
    if (filters.payment !== 'all' && order.paymentMethod !== filters.payment) return false;
    if (filters.delivery !== 'all' && order.deliveryOption !== filters.delivery) return false;
    if (
      !ignoreStatus &&
      filters.statuses.length > 0 &&
      !filters.statuses.includes(order.status)
    ) {
      return false;
    }
    return true;
  });
}

/** The next legal forward step in the fulfilment pipeline, if any. */
export function nextForwardStatus(order: Order): OrderStatus | null {
  const legal = ORDER_TRANSITIONS[order.status];
  return legal.find((status) => FULFILMENT_PIPELINE.includes(status)) ?? null;
}

/** Whether an order can still be moved forward (bulk "advance" action). */
export function isAdvanceable(order: Order): boolean {
  return nextForwardStatus(order) !== null;
}

export const ORDER_CSV_COLUMNS: CsvColumn<Order>[] = [
  { header: 'Order', value: (o) => o.id },
  { header: 'Placed', value: (o) => o.createdAt },
  { header: 'Customer', value: (o) => o.customerName },
  { header: 'Email', value: (o) => o.email },
  { header: 'Phone', value: (o) => o.phone },
  { header: 'Items', value: (o) => itemCount(o) },
  { header: 'Subtotal', value: (o) => o.subtotal },
  { header: 'Discount', value: (o) => o.discount },
  { header: 'Shipping', value: (o) => o.shipping },
  { header: 'Tax', value: (o) => o.tax },
  { header: 'Total', value: (o) => o.total },
  { header: 'Payment method', value: (o) => PAYMENT_METHOD_LABELS[o.paymentMethod] },
  { header: 'Payment status', value: (o) => PAYMENT_STATUS_META[o.paymentStatus].label },
  { header: 'Channel', value: (o) => SALES_CHANNEL_LABELS[o.channel] },
  { header: 'Delivery', value: (o) => DELIVERY_OPTION_LABELS[o.deliveryOption] },
  { header: 'Status', value: (o) => ORDER_STATUS_META[o.status].label },
  { header: 'Courier', value: (o) => o.courier ?? '' },
  { header: 'Tracking', value: (o) => o.trackingNumber ?? '' },
  { header: 'Promo', value: (o) => o.promoCode ?? '' },
  { header: 'Tags', value: (o) => o.tags.join(' '), format: (v) => v }
];
