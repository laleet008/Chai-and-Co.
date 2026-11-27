'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/cn';
import { ORDER_STATUSES, ORDER_STATUS_META } from '@/lib/admin/constants';
import { formatCompactPrice, formatNumber } from '@/lib/admin/format';
import { netOrders } from '@/lib/admin/analytics';
import type { Order, OrderStatus } from '@/lib/admin/types';
import type { StatusMeta } from '@/lib/admin/constants';

const DOT: Record<StatusMeta['tone'], string> = {
  neutral: 'bg-ink/40',
  info: 'bg-indigo-500',
  progress: 'bg-clay',
  success: 'bg-jade',
  warning: 'bg-gold',
  danger: 'bg-[#a6461f]'
};

/**
 * Clickable status summary strip for the fulfilment queue. Shows the count and
 * the total order value sitting in each status; clicking toggles that status
 * into the list filter.
 */
export function OrderStatusStrip({
  orders,
  active,
  onToggle,
  onClear
}: {
  orders: Order[];
  active: Set<OrderStatus>;
  onToggle: (status: OrderStatus) => void;
  onClear: () => void;
}) {
  const stats = useMemo(() => {
    const map = new Map<OrderStatus, { count: number; revenue: number }>();
    for (const status of ORDER_STATUSES) map.set(status, { count: 0, revenue: 0 });
    for (const order of orders) {
      const entry = map.get(order.status)!;
      entry.count += 1;
      entry.revenue += order.total;
    }
    return map;
  }, [orders]);

  const totalRevenue = useMemo(
    () => netOrders(orders).reduce((sum, order) => sum + order.total, 0),
    [orders]
  );

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
      <button
        type="button"
        onClick={onClear}
        className={cn(
          'rounded-lg border p-3 text-left transition-colors',
          active.size === 0
            ? 'border-clay/50 bg-clay/6'
            : 'border-ink/10 bg-paper/70 hover:border-ink/25'
        )}
      >
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-ink/60" aria-hidden />
          <span className="small-caps text-[10px] tracking-[0.16em] text-ink/50">
            All orders
          </span>
        </span>
        <span className="mt-1.5 block font-serif text-[22px] leading-none text-ink tabular-nums">
          {formatNumber(orders.length)}
        </span>
        <span className="mt-1 block text-[11px] text-ink/45 tabular-nums">
          {formatCompactPrice(totalRevenue)} net
        </span>
      </button>

      {ORDER_STATUSES.map((status) => {
        const meta = ORDER_STATUS_META[status];
        const entry = stats.get(status)!;
        const isActive = active.has(status);
        return (
          <button
            key={status}
            type="button"
            aria-pressed={isActive}
            onClick={() => onToggle(status)}
            className={cn(
              'rounded-lg border p-3 text-left transition-colors',
              isActive
                ? 'border-clay/50 bg-clay/6'
                : 'border-ink/10 bg-paper/70 hover:border-ink/25'
            )}
          >
            <span className="flex items-center gap-1.5">
              <span className={cn('inline-block h-1.5 w-1.5 rounded-full', DOT[meta.tone])} aria-hidden />
              <span className="small-caps truncate text-[10px] tracking-[0.16em] text-ink/50">
                {meta.label}
              </span>
            </span>
            <span className="mt-1.5 block font-serif text-[22px] leading-none text-ink tabular-nums">
              {formatNumber(entry.count)}
            </span>
            <span className="mt-1 block text-[11px] text-ink/45 tabular-nums">
              {formatCompactPrice(entry.revenue)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
