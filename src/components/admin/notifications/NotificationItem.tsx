'use client';

import { useRouter } from 'next/navigation';
import type { ComponentType, SVGProps } from 'react';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/admin/ui';
import { NOTIFICATION_KIND_META, SEVERITY_TONE } from '@/lib/admin/constants';
import { relativeTime } from '@/lib/admin/date';
import {
  CheckIcon,
  CustomersIcon,
  ExternalIcon,
  InventoryIcon,
  OrdersIcon,
  ReportsIcon,
  ReviewsIcon,
  SettingsIcon,
  TrashIcon,
  TruckIcon
} from '@/components/admin/layout/AdminIcons';
import type { AdminNotification, NotificationKind } from '@/lib/admin/types';

/** Line-art glyph for each notification family. */
export const NOTIFICATION_KIND_ICON: Record<
  NotificationKind,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  order: OrdersIcon,
  'low-stock': InventoryIcon,
  review: ReviewsIcon,
  customer: CustomersIcon,
  system: SettingsIcon,
  payment: ReportsIcon,
  shipping: TruckIcon
};

const SEVERITY_LABEL: Record<AdminNotification['severity'], string> = {
  critical: 'Critical',
  warning: 'Warning',
  info: 'Info',
  success: 'Resolved'
};

export function NotificationItem({
  notification,
  onOpen,
  onMarkRead,
  onDismiss
}: {
  notification: AdminNotification;
  onOpen: (notification: AdminNotification) => void;
  onMarkRead: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  const router = useRouter();
  const meta = NOTIFICATION_KIND_META[notification.kind];
  const Icon = NOTIFICATION_KIND_ICON[notification.kind];

  function handleOpen() {
    onOpen(notification);
    if (notification.href) router.push(notification.href);
  }

  return (
    <article
      className={cn(
        'group relative flex items-start gap-3 rounded-lg border px-4 py-3.5 transition-colors',
        notification.read
          ? 'border-ink/8 bg-paper/60 hover:border-ink/16'
          : 'border-clay/25 bg-clay/[0.04] hover:border-clay/40'
      )}
    >
      <span
        className={cn(
          'mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border',
          notification.read
            ? 'border-ink/10 bg-cream/70 text-ink/45'
            : 'border-clay/25 bg-clay/10 text-clay'
        )}
        aria-hidden
      >
        <Icon className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {!notification.read && (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-clay"
              aria-label="Unread"
            />
          )}
          <button
            type="button"
            onClick={handleOpen}
            className="min-w-0 max-w-full text-left text-[13.5px] font-medium text-ink underline-offset-2 hover:underline"
          >
            {notification.title}
          </button>
          <Badge tone={meta.tone}>{meta.label}</Badge>
          <Badge tone={SEVERITY_TONE[notification.severity]} dot>
            {SEVERITY_LABEL[notification.severity]}
          </Badge>
        </div>

        <p className="mt-1 text-[12.5px] leading-relaxed text-ink/60">
          {notification.body}
        </p>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink/40">
          {notification.actor && <span>{notification.actor}</span>}
          <span className="tabular-nums">{relativeTime(notification.at)}</span>
          {notification.read && <span>Read</span>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        {!notification.read && (
          <RowAction label="Mark as read" onClick={() => onMarkRead(notification.id)}>
            <CheckIcon className="h-4 w-4" />
          </RowAction>
        )}
        {notification.href && (
          <RowAction label="Open" onClick={handleOpen}>
            <ExternalIcon className="h-4 w-4" />
          </RowAction>
        )}
        <RowAction label="Dismiss" tone="danger" onClick={() => onDismiss(notification.id)}>
          <TrashIcon className="h-4 w-4" />
        </RowAction>
      </div>
    </article>
  );
}

function RowAction({
  label,
  onClick,
  tone = 'default',
  children
}: {
  label: string;
  onClick: () => void;
  tone?: 'default' | 'danger';
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        'grid h-8 w-8 place-items-center rounded-md border border-transparent text-ink/50 transition-colors',
        tone === 'danger'
          ? 'hover:border-[#a6461f]/30 hover:bg-[#a6461f]/8 hover:text-[#8a3413]'
          : 'hover:border-ink/12 hover:bg-ink/5 hover:text-ink'
      )}
    >
      {children}
    </button>
  );
}
