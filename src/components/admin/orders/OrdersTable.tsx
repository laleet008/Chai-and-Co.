'use client';

import { Badge, CodeBadge, DataTable, MetaBadge, type Column } from '@/components/admin/ui';
import {
  DELIVERY_OPTION_LABELS,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  SALES_CHANNEL_LABELS
} from '@/lib/admin/constants';
import { formatDate, relativeTime } from '@/lib/admin/date';
import { formatPrice } from '@/lib/admin/format';
import type { Order } from '@/lib/admin/types';
import type { SortState } from '@/lib/admin/filters';
import { itemCount, orderSortAccessors } from './order-filters';

/** Sortable fulfilment-queue table over the order book. */
export function OrdersTable({
  orders,
  sort,
  onSortChange,
  onRowClick,
  selected,
  onSelectedChange,
  density = 'comfortable',
  loading
}: {
  orders: Order[];
  sort: SortState<string> | null;
  onSortChange: (sort: SortState<string>) => void;
  onRowClick?: (order: Order) => void;
  selected: Set<string>;
  onSelectedChange: (ids: Set<string>) => void;
  density?: 'comfortable' | 'compact';
  loading?: boolean;
}) {
  const columns: Column<Order>[] = [
    {
      id: 'id',
      header: 'Order',
      sortAccessor: orderSortAccessors.id,
      cell: (order) => (
        <span className="flex flex-col gap-1">
          <CodeBadge>{order.id}</CodeBadge>
          <span className="text-[11px] text-ink/45 tabular-nums">
            {formatDate(order.createdAt)}
          </span>
        </span>
      )
    },
    {
      id: 'customer',
      header: 'Customer',
      sortAccessor: orderSortAccessors.customer,
      cell: (order) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[13px] font-medium text-ink">
            {order.customerName}
          </span>
          <span className="truncate text-[11.5px] text-ink/45">{order.email}</span>
        </span>
      )
    },
    {
      id: 'items',
      header: 'Items',
      align: 'right',
      sortAccessor: orderSortAccessors.items,
      hideBelow: 'sm',
      cell: (order) => (
        <span className="tabular-nums text-ink/70">{itemCount(order)}</span>
      )
    },
    {
      id: 'total',
      header: 'Total',
      align: 'right',
      sortAccessor: orderSortAccessors.total,
      cell: (order) => (
        <span className="font-medium tabular-nums text-ink">
          {formatPrice(order.total)}
        </span>
      )
    },
    {
      id: 'payment',
      header: 'Payment',
      sortAccessor: orderSortAccessors.payment,
      hideBelow: 'md',
      cell: (order) => (
        <span className="flex flex-col items-start gap-1">
          <span className="text-[12px] text-ink/70">
            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
          </span>
          <Badge tone={PAYMENT_STATUS_META[order.paymentStatus].tone} dot>
            {PAYMENT_STATUS_META[order.paymentStatus].label}
          </Badge>
        </span>
      )
    },
    {
      id: 'channel',
      header: 'Channel',
      sortAccessor: orderSortAccessors.channel,
      hideBelow: 'lg',
      cell: (order) => (
        <span className="text-[12px] text-ink/70">
          {SALES_CHANNEL_LABELS[order.channel]}
        </span>
      )
    },
    {
      id: 'delivery',
      header: 'Delivery',
      sortAccessor: orderSortAccessors.delivery,
      hideBelow: 'xl',
      cell: (order) => (
        <span className="text-[12px] text-ink/70">
          {DELIVERY_OPTION_LABELS[order.deliveryOption]}
        </span>
      )
    },
    {
      id: 'status',
      header: 'Status',
      sortAccessor: orderSortAccessors.status,
      cell: (order) => (
        <span className="flex flex-col items-start gap-1">
          <MetaBadge meta={ORDER_STATUS_META[order.status]} />
          {order.trackingNumber && (
            <span className="text-[10.5px] text-ink/40 tabular-nums">
              {relativeTime(order.updatedAt)}
            </span>
          )}
        </span>
      )
    }
  ];

  return (
    <DataTable<Order>
      columns={columns}
      rows={orders}
      rowKey={(order) => order.id}
      sort={sort}
      onSortChange={onSortChange}
      onRowClick={onRowClick}
      density={density}
      loading={loading}
      selectable
      selectedIds={selected}
      onSelectedChange={onSelectedChange}
      emptyTitle="No orders match"
      emptyDescription="Try a different search, widen the date range or clear the status filter."
    />
  );
}
