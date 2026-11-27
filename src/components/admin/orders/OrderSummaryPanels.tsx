'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AdminCard,
  Badge,
  CardHeader,
  CardSection,
  CodeBadge,
  DataTable,
  MetaBadge,
  TagInput,
  TextArea,
  type Column
} from '@/components/admin/ui';
import {
  DELIVERY_OPTION_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  SALES_CHANNEL_LABELS
} from '@/lib/admin/constants';
import { useAdminData } from '@/store/admin/data';
import { toast } from '@/store/admin/toast';
import { formatDate, formatDateTime, relativeTime } from '@/lib/admin/date';
import { formatNumber, formatPrice, initials } from '@/lib/admin/format';
import { ExternalIcon } from '@/components/admin/layout/AdminIcons';
import type {
  Customer,
  Order,
  OrderLine,
  OrderShippingAddress
} from '@/lib/admin/types';

const TAG_SUGGESTIONS = [
  'gift',
  'priority',
  'fragile',
  'wholesale',
  'sample',
  'repeat',
  'returning-customer'
];

/* ------------------------------------------------------------------ */
/* Customer                                                            */
/* ------------------------------------------------------------------ */

export function OrderCustomerPanel({
  order,
  customer
}: {
  order: Order;
  customer: Customer | null;
}) {
  return (
    <AdminCard>
      <CardHeader
        eyebrow="Buyer"
        title={order.customerName}
        actions={
          <Link
            href={`/admin/customers/${order.customerId}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-ink/15 px-3 py-1.5 text-[12px] text-ink/70 transition-colors hover:border-ink/30 hover:text-ink"
          >
            Profile
            <ExternalIcon className="h-3.5 w-3.5" />
          </Link>
        }
      />
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-medium text-paper">
          {initials(order.customerName)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] text-ink">{order.email}</p>
          <p className="truncate text-[12px] text-ink/50 tabular-nums">{order.phone}</p>
        </div>
      </div>

      {customer ? (
        <CardSection title="Lifetime with Chai & Co.">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Orders" value={formatNumber(customer.totalOrders)} />
            <Stat label="Spent" value={formatPrice(customer.totalSpent)} />
            <Stat label="AOV" value={formatPrice(Math.round(customer.averageOrderValue))} />
            <Stat label="LTV" value={formatPrice(Math.round(customer.lifetimeValue))} />
          </dl>
        </CardSection>
      ) : (
        <CardSection title="Lifetime with Chai & Co.">
          <p className="text-[12px] text-ink/50">
            No matching customer record was found for this order.
          </p>
        </CardSection>
      )}
    </AdminCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="small-caps text-[10px] tracking-[0.14em] text-ink/45">{label}</dt>
      <dd className="mt-0.5 font-serif text-[18px] leading-none text-ink tabular-nums">
        {value}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shipping                                                            */
/* ------------------------------------------------------------------ */

export function OrderShippingPanel({
  address,
  delivery,
  courier,
  trackingNumber
}: {
  address: OrderShippingAddress;
  delivery: Order['deliveryOption'];
  courier?: string;
  trackingNumber?: string;
}) {
  return (
    <AdminCard>
      <CardHeader eyebrow="Delivery" title="Shipping address" />
      <address className="not-italic text-[13px] leading-relaxed text-ink/75">
        <span className="block font-medium text-ink">
          {address.firstName} {address.lastName}
        </span>
        <span className="block">{address.address}</span>
        <span className="block">
          {address.city}, {address.district}
        </span>
        <span className="block">{address.country}</span>
        <span className="mt-1 block text-ink/50 tabular-nums">{address.phone}</span>
      </address>

      <CardSection title="Method & tracking">
        <div className="space-y-2 text-[12.5px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink/50">Delivery option</span>
            <span className="text-ink">{DELIVERY_OPTION_LABELS[delivery]}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink/50">Courier</span>
            <span className="text-ink">{courier ?? '—'}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink/50">Tracking</span>
            {trackingNumber ? (
              <CodeBadge>{trackingNumber}</CodeBadge>
            ) : (
              <span className="text-ink/40">Not assigned</span>
            )}
          </div>
        </div>
      </CardSection>
    </AdminCard>
  );
}

/* ------------------------------------------------------------------ */
/* Payment                                                             */
/* ------------------------------------------------------------------ */

export function OrderPaymentPanel({ order }: { order: Order }) {
  return (
    <AdminCard>
      <CardHeader
        eyebrow="Payment"
        title={PAYMENT_METHOD_LABELS[order.paymentMethod]}
        actions={
          <Badge tone={PAYMENT_STATUS_META[order.paymentStatus].tone} dot>
            {PAYMENT_STATUS_META[order.paymentStatus].label}
          </Badge>
        }
      />
      <div className="space-y-2 text-[12.5px]">
        <Row label="Channel" value={SALES_CHANNEL_LABELS[order.channel]} />
        <Row label="Placed" value={formatDateTime(order.createdAt)} />
        <Row label="Last update" value={relativeTime(order.updatedAt)} />
        <Row
          label="Promo code"
          value={order.promoCode ? <CodeBadge>{order.promoCode}</CodeBadge> : '—'}
        />
        {order.discount > 0 && (
          <Row label="Discount" value={formatPrice(order.discount)} />
        )}
      </div>
    </AdminCard>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-ink/50">{label}</span>
      <span className="text-ink">{value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Line items + totals                                                 */
/* ------------------------------------------------------------------ */

export function OrderLinesPanel({ order }: { order: Order }) {
  const columns: Column<OrderLine>[] = [
    {
      id: 'name',
      header: 'Item',
      cell: (line) => (
        <span className="flex min-w-0 flex-col">
          <span className="text-[13px] font-medium text-ink">{line.name}</span>
          <span className="text-[11px] text-ink/45">
            {line.sizeLabel}
            {line.batch ? ` · batch ${line.batch}` : ''}
          </span>
        </span>
      )
    },
    {
      id: 'unit',
      header: 'Unit price',
      align: 'right',
      hideBelow: 'sm',
      cell: (line) => (
        <span className="tabular-nums text-ink/70">{formatPrice(line.unitPrice)}</span>
      )
    },
    {
      id: 'qty',
      header: 'Qty',
      align: 'right',
      cell: (line) => <span className="tabular-nums text-ink/70">×{line.qty}</span>
    },
    {
      id: 'total',
      header: 'Line total',
      align: 'right',
      cell: (line) => (
        <span className="font-medium tabular-nums text-ink">
          {formatPrice(line.unitPrice * line.qty)}
        </span>
      )
    }
  ];

  return (
    <AdminCard padded={false}>
      <div className="p-5 pb-3">
        <CardHeader
          eyebrow="Basket"
          title={`${formatNumber(order.lines.reduce((n, l) => n + l.qty, 0))} items`}
        />
      </div>
      <DataTable<OrderLine>
        columns={columns}
        rows={order.lines}
        rowKey={(line) => line.id}
        className="border-0 rounded-none"
      />

      <dl className="space-y-1.5 border-t border-ink/8 p-5 text-[13px]">
        <TotalRow label="Subtotal" value={formatPrice(order.subtotal)} />
        {order.discount > 0 && (
          <TotalRow label="Discount" value={`− ${formatPrice(order.discount)}`} tone="jade" />
        )}
        <TotalRow label="Shipping" value={formatPrice(order.shipping)} />
        <TotalRow label="Tax" value={formatPrice(order.tax)} />
        <div className="mt-2 flex items-center justify-between border-t border-ink/10 pt-2.5">
          <dt className="font-medium text-ink">Total</dt>
          <dd className="font-serif text-[20px] leading-none text-ink tabular-nums">
            {formatPrice(order.total)}
          </dd>
        </div>
      </dl>
    </AdminCard>
  );
}

function TotalRow({
  label,
  value,
  tone
}: {
  label: string;
  value: string;
  tone?: 'jade';
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-ink/55">{label}</dt>
      <dd className={`tabular-nums ${tone === 'jade' ? 'text-jade' : 'text-ink/80'}`}>
        {value}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tags                                                                */
/* ------------------------------------------------------------------ */

export function OrderTagsPanel({
  order,
  canWrite
}: {
  order: Order;
  canWrite: boolean;
}) {
  const addOrderTag = useAdminData((s) => s.addOrderTag);
  const removeOrderTag = useAdminData((s) => s.removeOrderTag);

  return (
    <AdminCard>
      <CardHeader
        eyebrow="Organise"
        title="Tags"
        subtitle="Tag orders to group fulfilment or flag special handling."
      />
      {canWrite ? (
        <TagInput
          tags={order.tags}
          onAdd={(tag) => {
            addOrderTag(order.id, tag);
            toast.success('Tag added', tag);
          }}
          onRemove={(tag) => {
            removeOrderTag(order.id, tag);
            toast.info('Tag removed', tag);
          }}
          suggestions={TAG_SUGGESTIONS}
        />
      ) : order.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {order.tags.map((tag) => (
            <Badge key={tag} tone="neutral">
              {tag}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-[12px] text-ink/45">No tags.</p>
      )}
    </AdminCard>
  );
}

/* ------------------------------------------------------------------ */
/* Internal note                                                       */
/* ------------------------------------------------------------------ */

export function OrderNotePanel({
  order,
  canWrite
}: {
  order: Order;
  canWrite: boolean;
}) {
  const addOrderNote = useAdminData((s) => s.addOrderNote);
  const [note, setNote] = useState(order.note ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNote(order.note ?? '');
  }, [order.id, order.note]);

  function save() {
    if (note.trim().length > 600) {
      setError('Notes are limited to 600 characters.');
      return;
    }
    setError(null);
    addOrderNote(order.id, note.trim());
    toast.success('Internal note saved');
  }

  return (
    <AdminCard>
      <CardHeader
        eyebrow="Internal"
        title="Private note"
        subtitle="Visible only to your team — never shown to the customer."
      />
      <TextArea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Add packing instructions, gift message context, or a fulfilment reminder…"
        disabled={!canWrite}
        error={error ?? undefined}
        maxLength={620}
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-[11px] text-ink/40 tabular-nums">
          {note.length}/600
        </span>
        <button
          type="button"
          onClick={save}
          disabled={!canWrite || note.trim() === (order.note ?? '').trim()}
          className="inline-flex h-9 items-center rounded-md bg-ink px-4 text-[12.5px] font-medium text-paper transition-colors hover:bg-night disabled:cursor-not-allowed disabled:opacity-40"
        >
          Save note
        </button>
      </div>
    </AdminCard>
  );
}
