/**
 * Analytics engine for the merchant back-office.
 *
 * Every function here is pure: it takes a slice of the dataset plus a date
 * range and returns computed numbers. This keeps the dashboard, reports and
 * tests sharing a single source of truth for "how we count things".
 *
 * Counting conventions (documented once, applied everywhere):
 *  - "net" revenue excludes `cancelled` and `refunded` orders.
 *  - units sold counts every line quantity on a net order.
 *  - a customer is "new" in a range if their first order falls inside it.
 */

import type { TeaType } from '@/lib/products';
import type {
  AdminDataset,
  Customer,
  CustomerSegment,
  Discount,
  InventoryItem,
  Order,
  OrderStatus,
  PaymentMethod,
  SalesChannel
} from './types';
import {
  bucketKey,
  bucketLabel,
  eachDay,
  eachMonth,
  endOfDay,
  inRange,
  parseISO,
  parseISODate,
  previousRange,
  pickGranularity,
  rangeLengthDays,
  resolvePreset,
  toISO,
  type DateRange,
  type Granularity,
  type RangePreset
} from './date';
import { percentChange } from './format';

export type SeriesPoint = {
  key: string;
  label: string;
  value: number;
  secondary?: number;
};

export const NET_EXCLUDED: OrderStatus[] = ['cancelled', 'refunded'];

export function isNetOrder(order: Order): boolean {
  return !NET_EXCLUDED.includes(order.status);
}

export function ordersInRange(orders: Order[], range: DateRange): Order[] {
  return orders.filter((o) => inRange(o.createdAt, range));
}

export function netOrders(orders: Order[]): Order[] {
  return orders.filter(isNetOrder);
}

/* ------------------------------------------------------------------ */
/* KPI bundle                                                          */
/* ------------------------------------------------------------------ */

export type KpiDelta = {
  value: number;
  previous: number;
  delta: number; // percent
};

export type KpiSet = {
  revenue: KpiDelta;
  orders: KpiDelta;
  aov: KpiDelta;
  units: KpiDelta;
  newCustomers: KpiDelta;
  refundRate: KpiDelta;
  grossMargin: KpiDelta;
  repeatRate: KpiDelta;
};

function delta(value: number, previous: number): KpiDelta {
  return { value, previous, delta: percentChange(value, previous) };
}

export function grossMargin(
  orders: Order[],
  costByKey: Map<string, number>
): number {
  let revenue = 0;
  let cost = 0;
  for (const o of netOrders(orders)) {
    revenue += o.total;
    for (const l of o.lines) {
      cost +=
        (costByKey.get(`${l.productId}__${l.sizeGrams}`) ??
          l.unitPrice * 0.45) * l.qty;
    }
  }
  if (revenue === 0) return 0;
  return ((revenue - cost) / revenue) * 100;
}

export function buildCostMap(inventory: InventoryItem[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const i of inventory) map.set(i.key, i.costPrice);
  return map;
}

function newCustomerCount(customers: Customer[], range: DateRange): number {
  return customers.filter((c) => inRange(c.createdAt, range)).length;
}

function repeatRate(orders: Order[]): number {
  const net = netOrders(orders);
  if (!net.length) return 0;
  const byCustomer = new Map<string, number>();
  for (const o of net)
    byCustomer.set(o.customerId, (byCustomer.get(o.customerId) ?? 0) + 1);
  const repeat = [...byCustomer.values()].filter((n) => n > 1).length;
  return (repeat / byCustomer.size) * 100;
}

function refundRate(orders: Order[]): number {
  if (!orders.length) return 0;
  const refunded = orders.filter((o) => o.status === 'refunded').length;
  return (refunded / orders.length) * 100;
}

export function computeKpis(
  dataset: AdminDataset,
  range: DateRange,
  costByKey = buildCostMap(dataset.inventory)
): KpiSet {
  const prev = previousRange(range);
  const cur = ordersInRange(dataset.orders, range);
  const before = ordersInRange(dataset.orders, prev);

  const curNet = netOrders(cur);
  const beforeNet = netOrders(before);

  const revenue = curNet.reduce((s, o) => s + o.total, 0);
  const prevRevenue = beforeNet.reduce((s, o) => s + o.total, 0);

  const units = curNet.reduce(
    (s, o) => s + o.lines.reduce((n, l) => n + l.qty, 0),
    0
  );
  const prevUnits = beforeNet.reduce(
    (s, o) => s + o.lines.reduce((n, l) => n + l.qty, 0),
    0
  );

  const orders = curNet.length;
  const prevOrders = beforeNet.length;

  const aov = orders ? revenue / orders : 0;
  const prevAov = prevOrders ? prevRevenue / prevOrders : 0;

  const margin = grossMargin(cur, costByKey);
  const prevMargin = grossMargin(before, costByKey);

  return {
    revenue: delta(revenue, prevRevenue),
    orders: delta(orders, prevOrders),
    aov: delta(aov, prevAov),
    units: delta(units, prevUnits),
    newCustomers: delta(
      newCustomerCount(dataset.customers, range),
      newCustomerCount(dataset.customers, prev)
    ),
    refundRate: delta(refundRate(cur), refundRate(before)),
    grossMargin: delta(margin, prevMargin),
    repeatRate: delta(repeatRate(cur), repeatRate(before))
  };
}

/* ------------------------------------------------------------------ */
/* Time series                                                         */
/* ------------------------------------------------------------------ */

function emptySeries(
  range: DateRange,
  granularity: Granularity
): Map<string, SeriesPoint> {
  const map = new Map<string, SeriesPoint>();
  if (granularity === 'day') {
    for (const day of eachDay(range)) {
      map.set(day, {
        key: day,
        label: bucketLabel(day, 'day'),
        value: 0,
        secondary: 0
      });
    }
  } else if (granularity === 'month') {
    for (const m of eachMonth(range)) {
      map.set(m, {
        key: m,
        label: bucketLabel(m, 'month'),
        value: 0,
        secondary: 0
      });
    }
  } else {
    // week / quarter — lazily filled then sorted
  }
  return map;
}

export type SeriesOptions = {
  granularity?: Granularity;
  includeCancelled?: boolean;
};

export function revenueSeries(
  orders: Order[],
  range: DateRange,
  options: SeriesOptions = {}
): SeriesPoint[] {
  const granularity = options.granularity ?? pickGranularity(range);
  const map = emptySeries(range, granularity);
  const source = options.includeCancelled ? orders : netOrders(orders);

  for (const o of source) {
    if (!inRange(o.createdAt, range)) continue;
    const key = bucketKey(o.createdAt, granularity);
    const point = map.get(key) ?? {
      key,
      label: bucketLabel(key, granularity),
      value: 0,
      secondary: 0
    };
    point.value += o.total;
    point.secondary = (point.secondary ?? 0) + 1; // order count
    map.set(key, point);
  }

  return [...map.values()]
    .map((p) => ({ ...p, value: Math.round(p.value) }))
    .sort((a, b) => (a.key < b.key ? -1 : 1));
}

export function unitsSeries(
  orders: Order[],
  range: DateRange,
  granularity: Granularity
): SeriesPoint[] {
  const map = new Map<string, SeriesPoint>();
  for (const o of netOrders(orders)) {
    if (!inRange(o.createdAt, range)) continue;
    const key = bucketKey(o.createdAt, granularity);
    const point = map.get(key) ?? {
      key,
      label: bucketLabel(key, granularity),
      value: 0
    };
    point.value += o.lines.reduce((n, l) => n + l.qty, 0);
    map.set(key, point);
  }
  return [...map.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
}

export function customerGrowthSeries(
  customers: Customer[],
  range: DateRange,
  granularity: Granularity
): SeriesPoint[] {
  const map = new Map<string, SeriesPoint>();
  for (const c of customers) {
    if (!inRange(c.createdAt, range)) continue;
    const key = bucketKey(c.createdAt, granularity);
    const point = map.get(key) ?? {
      key,
      label: bucketLabel(key, granularity),
      value: 0
    };
    point.value += 1;
    map.set(key, point);
  }
  return [...map.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
}

export function cumulativeFromSeries(points: SeriesPoint[]): SeriesPoint[] {
  let running = 0;
  return points.map((p) => {
    running += p.value;
    return { ...p, value: running };
  });
}

/* ------------------------------------------------------------------ */
/* Breakdowns                                                          */
/* ------------------------------------------------------------------ */

export type Breakdown = {
  key: string;
  label: string;
  value: number;
  count: number;
  color?: string;
};

export function salesByChannel(orders: Order[], range: DateRange): Breakdown[] {
  const map = new Map<SalesChannel, Breakdown>();
  for (const o of netOrders(orders)) {
    if (!inRange(o.createdAt, range)) continue;
    const cur = map.get(o.channel) ?? {
      key: o.channel,
      label: o.channel,
      value: 0,
      count: 0
    };
    cur.value += o.total;
    cur.count += 1;
    map.set(o.channel, cur);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}

export function salesByPaymentMethod(
  orders: Order[],
  range: DateRange
): Breakdown[] {
  const map = new Map<PaymentMethod, Breakdown>();
  for (const o of netOrders(orders)) {
    if (!inRange(o.createdAt, range)) continue;
    const cur = map.get(o.paymentMethod) ?? {
      key: o.paymentMethod,
      label: o.paymentMethod,
      value: 0,
      count: 0
    };
    cur.value += o.total;
    cur.count += 1;
    map.set(o.paymentMethod, cur);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}

export function salesByTeaType(orders: Order[], range: DateRange): Breakdown[] {
  const map = new Map<string, Breakdown>();
  for (const o of netOrders(orders)) {
    if (!inRange(o.createdAt, range)) continue;
    for (const l of o.lines) {
      const key = l.teaType as string;
      const cur = map.get(key) ?? { key, label: key, value: 0, count: 0 };
      cur.value += l.unitPrice * l.qty;
      cur.count += l.qty;
      map.set(key, cur);
    }
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}

export function salesBySize(orders: Order[], range: DateRange): Breakdown[] {
  const map = new Map<string, Breakdown>();
  for (const o of netOrders(orders)) {
    if (!inRange(o.createdAt, range)) continue;
    for (const l of o.lines) {
      const key = String(l.sizeGrams);
      const cur = map.get(key) ?? {
        key,
        label: l.sizeLabel,
        value: 0,
        count: 0
      };
      cur.value += l.unitPrice * l.qty;
      cur.count += l.qty;
      map.set(key, cur);
    }
  }
  return [...map.values()].sort((a, b) => Number(a.key) - Number(b.key));
}

export function salesByDistrict(
  orders: Order[],
  range: DateRange,
  limit = 8
): Breakdown[] {
  const map = new Map<string, Breakdown>();
  for (const o of netOrders(orders)) {
    if (!inRange(o.createdAt, range)) continue;
    const key =
      o.shippingAddress.country === 'Nepal'
        ? o.shippingAddress.district
        : o.shippingAddress.country;
    const cur = map.get(key) ?? { key, label: key, value: 0, count: 0 };
    cur.value += o.total;
    cur.count += 1;
    map.set(key, cur);
  }
  return [...map.values()].sort((a, b) => b.value - a.value).slice(0, limit);
}

export function salesByWeekday(orders: Order[], range: DateRange): Breakdown[] {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const buckets = names.map<Breakdown>((n) => ({
    key: n,
    label: n,
    value: 0,
    count: 0
  }));
  for (const o of netOrders(orders)) {
    if (!inRange(o.createdAt, range)) continue;
    const idx = parseISO(o.createdAt).getUTCDay();
    buckets[idx]!.value += o.total;
    buckets[idx]!.count += 1;
  }
  return buckets;
}

export type HeatmapCell = {
  weekday: number; // 0-6
  hour: number; // 0-23
  value: number;
  count: number;
};

export function hourOfDayHeatmap(
  orders: Order[],
  range: DateRange
): HeatmapCell[] {
  const grid: HeatmapCell[] = [];
  for (let w = 0; w < 7; w++) {
    for (let h = 0; h < 24; h++) {
      grid.push({ weekday: w, hour: h, value: 0, count: 0 });
    }
  }
  const index = (w: number, h: number) => w * 24 + h;
  for (const o of netOrders(orders)) {
    if (!inRange(o.createdAt, range)) continue;
    const d = parseISO(o.createdAt);
    const cell = grid[index(d.getUTCDay(), d.getUTCHours())]!;
    cell.value += o.total;
    cell.count += 1;
  }
  return grid;
}

/* ------------------------------------------------------------------ */
/* Product performance                                                 */
/* ------------------------------------------------------------------ */

export type ProductPerformance = {
  productId: string;
  name: string;
  accent: string;
  teaType: TeaType;
  revenue: number;
  units: number;
  orders: number;
  aov: number;
  share: number;
};

export function productPerformance(
  orders: Order[],
  range: DateRange,
  catalogue: { id: string; name: string; accent: string; teaType: TeaType }[]
): ProductPerformance[] {
  const map = new Map<string, ProductPerformance>();
  const meta = new Map(catalogue.map((c) => [c.id, c]));
  let total = 0;

  for (const o of netOrders(orders)) {
    if (!inRange(o.createdAt, range)) continue;
    for (const l of o.lines) {
      const m = meta.get(l.productId);
      const cur =
        map.get(l.productId) ??
        ({
          productId: l.productId,
          name: m?.name ?? l.name,
          accent: m?.accent ?? l.accent,
          teaType: m?.teaType ?? l.teaType,
          revenue: 0,
          units: 0,
          orders: 0,
          aov: 0,
          share: 0
        } satisfies ProductPerformance);
      cur.revenue += l.unitPrice * l.qty;
      cur.units += l.qty;
      cur.orders += 1;
      total += l.unitPrice * l.qty;
      map.set(l.productId, cur);
    }
  }

  const list = [...map.values()].map((p) => ({
    ...p,
    aov: p.orders ? p.revenue / p.orders : 0,
    share: total ? (p.revenue / total) * 100 : 0
  }));
  return list.sort((a, b) => b.revenue - a.revenue);
}

export function topProducts(
  orders: Order[],
  range: DateRange,
  catalogue: Parameters<typeof productPerformance>[2],
  limit = 5
): ProductPerformance[] {
  return productPerformance(orders, range, catalogue).slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Inventory analytics                                                 */
/* ------------------------------------------------------------------ */

export type InventoryValuation = {
  costValue: number;
  retailValue: number;
  potentialMargin: number;
  totalUnits: number;
  totalGrams: number;
  skuCount: number;
  lowStockCount: number;
  outOfStockCount: number;
};

export function inventoryValuation(items: InventoryItem[]): InventoryValuation {
  let costValue = 0;
  let retailValue = 0;
  let totalUnits = 0;
  let totalGrams = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const i of items) {
    costValue += i.costPrice * i.onHand;
    retailValue += i.retailPrice * i.onHand;
    totalUnits += i.onHand;
    totalGrams += i.onHand * i.sizeGrams;
    if (i.onHand === 0) outOfStockCount += 1;
    else if (i.onHand <= i.reorderPoint) lowStockCount += 1;
  }

  return {
    costValue,
    retailValue,
    potentialMargin: retailValue
      ? ((retailValue - costValue) / retailValue) * 100
      : 0,
    totalUnits,
    totalGrams,
    skuCount: items.length,
    lowStockCount,
    outOfStockCount
  };
}

export function overstockedItems(
  items: InventoryItem[],
  multiplier = 6
): InventoryItem[] {
  return items
    .filter((i) => i.onHand > i.reorderPoint * multiplier)
    .sort((a, b) => b.onHand - a.onHand);
}

export function lowStockItems(items: InventoryItem[]): InventoryItem[] {
  return items
    .filter((i) => i.onHand <= i.reorderPoint)
    .sort((a, b) => a.onHand - b.onHand);
}

export function stockTurnover(
  items: InventoryItem[],
  orders: Order[],
  range: DateRange
): number {
  const unitsSold = netOrders(ordersInRange(orders, range)).reduce(
    (s, o) => s + o.lines.reduce((n, l) => n + l.qty, 0),
    0
  );
  const avgStock = items.reduce((s, i) => s + i.onHand, 0) || 1;
  return unitsSold / avgStock;
}

export type RestockSuggestion = {
  item: InventoryItem;
  suggestedQty: number;
  reason: string;
  urgency: 'critical' | 'high' | 'medium';
};

export function restockSuggestions(
  items: InventoryItem[],
  orders: Order[],
  range: DateRange
): RestockSuggestion[] {
  const velocity = new Map<string, number>();
  const days = Math.max(1, rangeLengthDays(range));
  for (const o of netOrders(ordersInRange(orders, range))) {
    for (const l of o.lines) {
      const key = `${l.productId}__${l.sizeGrams}`;
      velocity.set(key, (velocity.get(key) ?? 0) + l.qty);
    }
  }

  const out: RestockSuggestion[] = [];
  for (const item of items) {
    const sold = velocity.get(item.key) ?? 0;
    const perDay = sold / days;
    const coverDays = perDay > 0 ? item.onHand / perDay : Infinity;
    if (coverDays > 21 && item.onHand > item.reorderPoint) continue;
    const suggestedQty = Math.max(item.reorderQty, Math.ceil(perDay * 45));
    const urgency: RestockSuggestion['urgency'] =
      item.onHand === 0 ? 'critical' : coverDays < 7 ? 'high' : 'medium';
    out.push({
      item,
      suggestedQty,
      reason:
        item.onHand === 0
          ? 'Out of stock — reorder immediately.'
          : perDay > 0
            ? `Approx. ${perDay.toFixed(1)} units/day → ~${Math.round(coverDays)} days of cover.`
            : 'Below reorder point with no recent velocity.',
      urgency
    });
  }
  return out.sort((a, b) => {
    const rank = { critical: 0, high: 1, medium: 2 } as const;
    return rank[a.urgency] - rank[b.urgency];
  });
}

/* ------------------------------------------------------------------ */
/* Customer analytics                                                  */
/* ------------------------------------------------------------------ */

export function segmentBreakdown(customers: Customer[]): Breakdown[] {
  const map = new Map<CustomerSegment, Breakdown>();
  for (const c of customers) {
    const cur = map.get(c.segment) ?? {
      key: c.segment,
      label: c.segment,
      value: 0,
      count: 0
    };
    cur.value += c.totalSpent;
    cur.count += 1;
    map.set(c.segment, cur);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

export type CohortRow = {
  cohort: string; // YYYY-MM
  label: string;
  size: number;
  retention: number[]; // index = months since first order
};

export function buildCohorts(
  customers: Customer[],
  orders: Order[],
  months = 6
): CohortRow[] {
  const byCustomer = new Map<string, Order[]>();
  for (const o of netOrders(orders)) {
    const list = byCustomer.get(o.customerId) ?? [];
    list.push(o);
    byCustomer.set(o.customerId, list);
  }

  const groups = new Map<string, string[]>();
  for (const c of customers) {
    const first = parseISO(c.createdAt);
    const key = `${first.getUTCFullYear()}-${String(first.getUTCMonth() + 1).padStart(2, '0')}`;
    const list = groups.get(key) ?? [];
    list.push(c.id);
    groups.set(key, list);
  }

  const rows: CohortRow[] = [];
  const keys = [...groups.keys()].sort().slice(-months);

  for (const key of keys) {
    const ids = groups.get(key)!;
    const [y, m] = key.split('-').map(Number) as [number, number];
    const base = new Date(Date.UTC(y, m - 1, 1));
    const retention: number[] = [];
    for (let offset = 0; offset < months; offset++) {
      const start = new Date(
        Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + offset, 1)
      );
      const end = new Date(
        Date.UTC(
          base.getUTCFullYear(),
          base.getUTCMonth() + offset + 1,
          0,
          23,
          59,
          59,
          999
        )
      );
      let active = 0;
      for (const id of ids) {
        const cos = byCustomer.get(id) ?? [];
        if (
          cos.some((o) => {
            const t = parseISO(o.createdAt).getTime();
            return t >= start.getTime() && t <= end.getTime();
          })
        ) {
          active += 1;
        }
      }
      retention.push(ids.length ? (active / ids.length) * 100 : 0);
    }
    rows.push({
      cohort: key,
      label: bucketLabel(key, 'month'),
      size: ids.length,
      retention
    });
  }
  return rows;
}

export function repeatPurchaseRate(customers: Customer[]): number {
  if (!customers.length) return 0;
  const repeat = customers.filter((c) => c.totalOrders > 1).length;
  return (repeat / customers.length) * 100;
}

export function averageLifetimeValue(customers: Customer[]): number {
  if (!customers.length) return 0;
  return customers.reduce((s, c) => s + c.lifetimeValue, 0) / customers.length;
}

export type CustomerRfm = {
  customer: Customer;
  recency: number; // days since last order
  frequency: number; // orders
  monetary: number; // total spent
  score: number; // 1-5 composite
};

export function rfmAnalysis(
  customers: Customer[],
  now: Date = new Date()
): CustomerRfm[] {
  const rows = customers.map((c) => {
    const recency = c.lastOrderAt
      ? Math.round(
          (now.getTime() - parseISO(c.lastOrderAt).getTime()) / 86_400_000
        )
      : 9999;
    return {
      customer: c,
      recency,
      frequency: c.totalOrders,
      monetary: c.totalSpent,
      score: 0
    };
  });
  if (!rows.length) return rows;

  const maxFreq = Math.max(...rows.map((r) => r.frequency), 1);
  const maxMon = Math.max(...rows.map((r) => r.monetary), 1);
  const maxRec = Math.max(
    ...rows.map((r) => (r.recency === 9999 ? 0 : r.recency)),
    1
  );

  for (const r of rows) {
    const rScore = r.recency === 9999 ? 1 : 5 - (r.recency / maxRec) * 4;
    const fScore = 1 + (r.frequency / maxFreq) * 4;
    const mScore = 1 + (r.monetary / maxMon) * 4;
    r.score = Math.round(((rScore + fScore + mScore) / 3) * 10) / 10;
  }
  return rows.sort((a, b) => b.score - a.score);
}

/* ------------------------------------------------------------------ */
/* Discounts                                                           */
/* ------------------------------------------------------------------ */

export type DiscountPerformance = {
  discount: Discount;
  redemptionCount: number;
  revenue: number;
  discountGiven: number;
  aov: number;
  roi: number;
};

export function discountPerformance(
  orders: Order[],
  discounts: Discount[]
): DiscountPerformance[] {
  return discounts.map((d) => {
    const redeemed = orders.filter(
      (o) => o.promoCode === d.code && isNetOrder(o)
    );
    const revenue = redeemed.reduce((s, o) => s + o.total, 0);
    const discountGiven = redeemed.reduce((s, o) => s + o.discount, 0);
    return {
      discount: d,
      redemptionCount: redeemed.length,
      revenue,
      discountGiven,
      aov: redeemed.length ? revenue / redeemed.length : 0,
      roi: discountGiven ? revenue / discountGiven : 0
    };
  });
}

/* ------------------------------------------------------------------ */
/* Fulfilment / funnel                                                 */
/* ------------------------------------------------------------------ */

export type FunnelStep = {
  stage: string;
  label: string;
  count: number;
  conversion: number;
};

export function fulfilmentFunnel(
  orders: Order[],
  range: DateRange
): FunnelStep[] {
  const inRangeOrders = ordersInRange(orders, range);
  const total = inRangeOrders.length || 1;
  const confirmed = inRangeOrders.filter(
    (o) => o.status !== 'pending' && o.status !== 'cancelled'
  ).length;
  const packed = inRangeOrders.filter((o) =>
    ['packed', 'shipped', 'delivered'].includes(o.status)
  ).length;
  const shipped = inRangeOrders.filter((o) =>
    ['shipped', 'delivered'].includes(o.status)
  ).length;
  const delivered = inRangeOrders.filter(
    (o) => o.status === 'delivered'
  ).length;

  return [
    {
      stage: 'placed',
      label: 'Orders placed',
      count: inRangeOrders.length,
      conversion: 100
    },
    {
      stage: 'confirmed',
      label: 'Confirmed',
      count: confirmed,
      conversion: (confirmed / total) * 100
    },
    {
      stage: 'packed',
      label: 'Packed',
      count: packed,
      conversion: (packed / total) * 100
    },
    {
      stage: 'shipped',
      label: 'Shipped',
      count: shipped,
      conversion: (shipped / total) * 100
    },
    {
      stage: 'delivered',
      label: 'Delivered',
      count: delivered,
      conversion: (delivered / total) * 100
    }
  ];
}

export type StorefrontFunnel = { stage: string; label: string; count: number };

/** Simulated storefront funnel derived deterministically from order volume. */
export function storefrontFunnel(
  orders: Order[],
  range: DateRange
): StorefrontFunnel[] {
  const net = netOrders(ordersInRange(orders, range)).length;
  const sessions = Math.round(net * 38.4);
  const productViews = Math.round(sessions * 0.42);
  const addToCart = Math.round(productViews * 0.21);
  const checkout = Math.round(addToCart * 0.55);
  const purchased = net;
  return [
    { stage: 'sessions', label: 'Sessions', count: sessions },
    { stage: 'views', label: 'Product views', count: productViews },
    { stage: 'cart', label: 'Added to cart', count: addToCart },
    { stage: 'checkout', label: 'Reached checkout', count: checkout },
    { stage: 'purchase', label: 'Purchased', count: purchased }
  ];
}

export function averageFulfilmentHours(
  orders: Order[],
  range: DateRange
): number {
  const delivered = ordersInRange(orders, range).filter(
    (o) => o.status === 'delivered'
  );
  if (!delivered.length) return 0;
  const total = delivered.reduce((s, o) => {
    const placed = parseISO(o.createdAt).getTime();
    const done = parseISO(o.updatedAt).getTime();
    return s + (done - placed) / 3_600_000;
  }, 0);
  return total / delivered.length;
}

/* ------------------------------------------------------------------ */
/* Forecasting                                                         */
/* ------------------------------------------------------------------ */

/** Ordinary least-squares linear regression, returning slope + intercept. */
export function linearRegression(values: number[]): {
  slope: number;
  intercept: number;
  r2: number;
} {
  const n = values.length;
  if (n < 2) return { slope: 0, intercept: values[0] ?? 0, r2: 0 };
  const xs = values.map((_, i) => i);
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i]! - meanX) * (values[i]! - meanY);
    den += (xs[i]! - meanX) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * xs[i]!;
    ssTot += (values[i]! - meanY) ** 2;
    ssRes += (values[i]! - pred) ** 2;
  }
  const r2 = ssTot === 0 ? 0 : 1 - ssRes / ssTot;
  return { slope, intercept, r2 };
}

export type ForecastPoint = {
  key: string;
  label: string;
  actual: number | null;
  forecast: number | null;
};

export function forecastRevenue(
  orders: Order[],
  range: DateRange,
  periodsAhead = 6
): ForecastPoint[] {
  const granularity: Granularity = 'month';
  const series = revenueSeries(orders, range, { granularity });
  const { slope, intercept } = linearRegression(series.map((p) => p.value));

  const points: ForecastPoint[] = series.map((p) => ({
    key: p.key,
    label: p.label,
    actual: p.value,
    forecast: null
  }));

  if (series.length) {
    const lastKey = series[series.length - 1]!.key;
    const [y, m] = lastKey.split('-').map(Number) as [number, number];
    for (let i = 1; i <= periodsAhead; i++) {
      const d = new Date(Date.UTC(y, m - 1 + i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const idx = series.length - 1 + i;
      points.push({
        key,
        label: bucketLabel(key, granularity),
        actual: null,
        forecast: Math.max(0, Math.round(intercept + slope * idx))
      });
    }
  }
  return points;
}

export function projectedMonthEnd(
  orders: Order[],
  range: DateRange,
  now: Date = new Date()
): { projected: number; toDate: number; elapsed: number } {
  const monthStart = toISO(
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  );
  const mtd: DateRange = { from: monthStart, to: toISO(now) };
  const toDate = netOrders(ordersInRange(orders, mtd)).reduce(
    (s, o) => s + o.total,
    0
  );
  const daysElapsed = Math.max(1, now.getUTCDate());
  const daysInMonthTotal = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const projected = (toDate / daysElapsed) * daysInMonthTotal;
  void range;
  return { projected: Math.round(projected), toDate, elapsed: daysElapsed };
}

/* ------------------------------------------------------------------ */
/* Comparison helper                                                   */
/* ------------------------------------------------------------------ */

export type ComparisonRow = {
  label: string;
  current: number;
  previous: number;
  delta: number;
  format: 'currency' | 'number' | 'percent';
};

export function compareRanges(
  dataset: AdminDataset,
  range: DateRange,
  costByKey = buildCostMap(dataset.inventory)
): ComparisonRow[] {
  const cur = computeKpis(dataset, range, costByKey);
  const rows: ComparisonRow[] = [
    {
      label: 'Net revenue',
      current: cur.revenue.value,
      previous: cur.revenue.previous,
      delta: cur.revenue.delta,
      format: 'currency'
    },
    {
      label: 'Orders',
      current: cur.orders.value,
      previous: cur.orders.previous,
      delta: cur.orders.delta,
      format: 'number'
    },
    {
      label: 'Units sold',
      current: cur.units.value,
      previous: cur.units.previous,
      delta: cur.units.delta,
      format: 'number'
    },
    {
      label: 'Average order value',
      current: cur.aov.value,
      previous: cur.aov.previous,
      delta: cur.aov.delta,
      format: 'currency'
    },
    {
      label: 'New customers',
      current: cur.newCustomers.value,
      previous: cur.newCustomers.previous,
      delta: cur.newCustomers.delta,
      format: 'number'
    },
    {
      label: 'Gross margin',
      current: cur.grossMargin.value,
      previous: cur.grossMargin.previous,
      delta: cur.grossMargin.delta,
      format: 'percent'
    },
    {
      label: 'Refund rate',
      current: cur.refundRate.value,
      previous: cur.refundRate.previous,
      delta: cur.refundRate.delta,
      format: 'percent'
    },
    {
      label: 'Repeat rate',
      current: cur.repeatRate.value,
      previous: cur.repeatRate.previous,
      delta: cur.repeatRate.delta,
      format: 'percent'
    }
  ];
  return rows;
}

/* ------------------------------------------------------------------ */
/* Dashboard roll-up                                                   */
/* ------------------------------------------------------------------ */

export type DashboardSnapshot = {
  range: DateRange;
  previous: DateRange;
  kpis: KpiSet;
  revenue: SeriesPoint[];
  granularity: Granularity;
  channels: Breakdown[];
  paymentMethods: Breakdown[];
  teaTypes: Breakdown[];
  topProducts: ProductPerformance[];
  lowStock: InventoryItem[];
  recentOrders: Order[];
  valuation: InventoryValuation;
  projected: { projected: number; toDate: number; elapsed: number };
};

export function buildDashboardSnapshot(
  dataset: AdminDataset,
  range: DateRange,
  now: Date = new Date()
): DashboardSnapshot {
  const costByKey = buildCostMap(dataset.inventory);
  const granularity = pickGranularity(range);
  return {
    range,
    previous: previousRange(range),
    kpis: computeKpis(dataset, range, costByKey),
    revenue: revenueSeries(dataset.orders, range, { granularity }),
    granularity,
    channels: salesByChannel(dataset.orders, range),
    paymentMethods: salesByPaymentMethod(dataset.orders, range),
    teaTypes: salesByTeaType(dataset.orders, range),
    topProducts: topProducts(
      dataset.orders,
      range,
      dataset.products.map((p) => ({
        id: p.id,
        name: p.name,
        accent: p.accent,
        teaType: p.teaType
      })),
      5
    ),
    lowStock: lowStockItems(dataset.inventory).slice(0, 5),
    recentOrders: [...dataset.orders]
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 8),
    valuation: inventoryValuation(dataset.inventory),
    projected: projectedMonthEnd(dataset.orders, range, now)
  };
}

export function presetRange(
  preset: RangePreset,
  now: Date = new Date()
): DateRange {
  return resolvePreset(preset, now);
}

export function rangeToQuery(range: DateRange): string {
  return `from=${range.from}&to=${range.to}`;
}

export { endOfDay, parseISODate };
