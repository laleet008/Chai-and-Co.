'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ORDER_STATUS_META, ORDER_TRANSITIONS } from '@/lib/admin/constants';
import { useAdminData } from '@/store/admin/data';
import { toast } from '@/store/admin/toast';
import { Badge, useConfirm } from '@/components/admin/ui';
import {
  CheckIcon,
  PackageIcon,
  RefreshIcon,
  TrashIcon,
  TruckIcon
} from '@/components/admin/layout/AdminIcons';
import type { Order, OrderStatus } from '@/lib/admin/types';
import type { ReactNode } from 'react';

const TRANSITION_ICON: Partial<Record<OrderStatus, ReactNode>> = {
  confirmed: <CheckIcon className="h-4 w-4" />,
  packed: <PackageIcon className="h-4 w-4" />,
  shipped: <TruckIcon className="h-4 w-4" />,
  delivered: <CheckIcon className="h-4 w-4" />,
  cancelled: <TrashIcon className="h-4 w-4" />,
  refunded: <RefreshIcon className="h-4 w-4" />
};

function transitionLabel(status: OrderStatus): string {
  if (status === 'refunded') return 'Issue refund';
  if (status === 'cancelled') return 'Cancel order';
  return `Mark ${ORDER_STATUS_META[status].label.toLowerCase()}`;
}

/** Status workflow, refund, print and copy actions for a single order. */
export function OrderActions({ order, canWrite }: { order: Order; canWrite: boolean }) {
  const updateOrderStatus = useAdminData((s) => s.updateOrderStatus);
  const refundOrder = useAdminData((s) => s.refundOrder);
  const confirm = useConfirm();
  const [busy, setBusy] = useState<OrderStatus | null>(null);

  const legal = ORDER_TRANSITIONS[order.status];

  async function handleTransition(target: OrderStatus) {
    const destructive = target === 'cancelled' || target === 'refunded';
    if (destructive) {
      const ok = await confirm({
        title: target === 'refunded' ? 'Issue a full refund?' : 'Cancel this order?',
        description:
          target === 'refunded'
            ? 'The order will be marked refunded and the payment status updated. This cannot be undone.'
            : 'The order will be cancelled and removed from the fulfilment pipeline.',
        confirmLabel: target === 'refunded' ? 'Issue refund' : 'Cancel order',
        tone: 'danger'
      });
      if (!ok) return;
    }
    setBusy(target);
    try {
      if (target === 'refunded') refundOrder(order.id);
      else updateOrderStatus(order.id, target);
      toast.success(`Order ${order.id} → ${ORDER_STATUS_META[target].label}`);
    } catch {
      toast.error('Could not update the order', 'Please retry.');
    } finally {
      setBusy(null);
    }
  }

  function handlePrint() {
    if (typeof window === 'undefined') return;
    window.print();
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(order.id);
      toast.success('Order id copied', order.id);
    } catch {
      toast.error('Could not copy', 'Your browser blocked clipboard access.');
    }
  }

  return (
    <div className="space-y-4">
      {!canWrite && (
        <Badge tone="neutral">Read-only · you lack orders:write</Badge>
      )}

      <div>
        <p className="small-caps mb-2 text-[10px] tracking-[0.18em] text-ink/45">
          Move this order
        </p>
        {legal.length === 0 ? (
          <p className="rounded-md border border-ink/10 bg-cream/40 px-3 py-2 text-[12px] text-ink/50">
            This order is closed — no further transitions are available.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {legal.map((target) => {
              const destructive = target === 'cancelled' || target === 'refunded';
              return (
                <button
                  key={target}
                  type="button"
                  disabled={!canWrite || busy !== null}
                  onClick={() => handleTransition(target)}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[12.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                    destructive
                      ? 'border-[#a6461f]/30 text-[#8a3413] hover:bg-[#a6461f]/8'
                      : 'border-ink/20 bg-ink text-paper hover:bg-night'
                  )}
                >
                  {TRANSITION_ICON[target]}
                  {busy === target ? 'Working…' : transitionLabel(target)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-ink/8 pt-4">
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-ink/15 px-3 text-[12.5px] text-ink/70 transition-colors hover:border-ink/30 hover:text-ink"
        >
          Print packing slip
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-ink/15 px-3 text-[12.5px] text-ink/70 transition-colors hover:border-ink/30 hover:text-ink"
        >
          Copy order id
        </button>
      </div>
    </div>
  );
}
