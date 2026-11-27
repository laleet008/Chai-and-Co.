'use client';

import { EmptyState, LoadingState } from '@/components/admin/ui';
import { addDays, formatDate, isSameDay, parseISO } from '@/lib/admin/date';
import { pluralize } from '@/lib/admin/format';
import { NotificationItem } from './NotificationItem';
import type { AdminNotification } from '@/lib/admin/types';

export type NotificationGroup = { label: string; items: AdminNotification[] };

/** Bucket notifications into Today / Yesterday / dated groups (input order kept). */
export function groupNotificationsByDay(
  notifications: AdminNotification[],
  now: Date = new Date()
): NotificationGroup[] {
  const groups: NotificationGroup[] = [];
  const index = new Map<string, NotificationGroup>();

  for (const notification of notifications) {
    const at = parseISO(notification.at);
    let label: string;
    if (isSameDay(at, now)) label = 'Today';
    else if (isSameDay(at, addDays(now, -1))) label = 'Yesterday';
    else label = formatDate(notification.at);

    let group = index.get(label);
    if (!group) {
      group = { label, items: [] };
      index.set(label, group);
      groups.push(group);
    }
    group.items.push(notification);
  }

  return groups;
}

export function NotificationList({
  notifications,
  loading,
  onOpen,
  onMarkRead,
  onDismiss
}: {
  notifications: AdminNotification[];
  loading?: boolean;
  onOpen: (notification: AdminNotification) => void;
  onMarkRead: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  if (loading) return <LoadingState label="Loading your alerts…" />;

  if (notifications.length === 0) {
    return (
      <EmptyState
        title="All caught up"
        description="No alerts match the current filters. New orders, stock warnings and reviews will land here."
      />
    );
  }

  const groups = groupNotificationsByDay(notifications);

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.label} aria-label={group.label}>
          <div className="mb-2.5 flex items-center gap-3">
            <p className="small-caps text-[10px] tracking-[0.22em] text-ink/45">
              {group.label}
            </p>
            <span className="h-px flex-1 bg-ink/10" aria-hidden />
            <span className="text-[11px] tabular-nums text-ink/40">
              {pluralize(group.items.length, 'alert')}
            </span>
          </div>
          <div className="space-y-2">
            {group.items.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onOpen={onOpen}
                onMarkRead={onMarkRead}
                onDismiss={onDismiss}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
