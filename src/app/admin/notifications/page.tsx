'use client';

import { useMemo, useState } from 'react';
import { useAdminBootstrap, useDebouncedValue } from '@/lib/admin/hooks';
import { useAdminData } from '@/store/admin/data';
import { toast } from '@/store/admin/toast';
import { matchesQuery, paginate } from '@/lib/admin/filters';
import { NOTIFICATION_KIND_META } from '@/lib/admin/constants';
import { formatNumber, pluralize } from '@/lib/admin/format';
import {
  CardGrid,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
  StatCard,
  Toolbar,
  ToolbarButton
} from '@/components/admin/ui';
import { CheckIcon } from '@/components/admin/layout/AdminIcons';
import {
  NotificationFilters,
  type NotificationSort
} from '@/components/admin/notifications/NotificationFilters';
import { NotificationList } from '@/components/admin/notifications/NotificationList';
import type {
  AdminNotification,
  NotificationKind,
  NotificationSeverity
} from '@/lib/admin/types';

const SEVERITY_RANK: Record<NotificationSeverity, number> = {
  critical: 3,
  warning: 2,
  info: 1,
  success: 0
};

type Summary = {
  unread: number;
  critical: number;
  warning: number;
  info: number;
  success: number;
  total: number;
};

const EMPTY_SUMMARY: Summary = {
  unread: 0,
  critical: 0,
  warning: 0,
  info: 0,
  success: 0,
  total: 0
};

export default function NotificationsPage() {
  const { dataset, ready, error } = useAdminBootstrap();
  const markRead = useAdminData((s) => s.markNotificationRead);
  const markAllRead = useAdminData((s) => s.markAllNotificationsRead);
  const dismiss = useAdminData((s) => s.dismissNotification);

  const [search, setSearch] = useState('');
  const [kinds, setKinds] = useState<Set<NotificationKind>>(new Set());
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [sort, setSort] = useState<NotificationSort>('newest');
  const [pageNum, setPageNum] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const query = useDebouncedValue(search, 220);

  const summary = useMemo<Summary>(() => {
    if (!dataset) return EMPTY_SUMMARY;
    const acc: Summary = { ...EMPTY_SUMMARY };
    for (const n of dataset.notifications) {
      acc.total += 1;
      if (!n.read) acc.unread += 1;
      acc[n.severity] += 1;
    }
    return acc;
  }, [dataset]);

  const kindOptions = useMemo(() => {
    if (!dataset) return [];
    const counts = new Map<NotificationKind, number>();
    for (const n of dataset.notifications) {
      counts.set(n.kind, (counts.get(n.kind) ?? 0) + 1);
    }
    return (Object.keys(NOTIFICATION_KIND_META) as NotificationKind[])
      .map((kind) => ({
        value: kind,
        label: NOTIFICATION_KIND_META[kind].label,
        count: counts.get(kind) ?? 0
      }))
      .filter((option) => (option.count ?? 0) > 0);
  }, [dataset]);

  const filtered = useMemo(() => {
    if (!dataset) return [];
    let rows = dataset.notifications;
    if (unreadOnly) rows = rows.filter((n) => !n.read);
    if (kinds.size > 0) rows = rows.filter((n) => kinds.has(n.kind));
    rows = rows.filter((n) =>
      matchesQuery(query, n.title, n.body, n.actor, NOTIFICATION_KIND_META[n.kind].label)
    );

    const sorted = [...rows];
    sorted.sort((a, b) => {
      const byDate = a.at < b.at ? 1 : a.at > b.at ? -1 : 0;
      if (sort === 'severity') {
        return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] || byDate;
      }
      if (sort === 'kind') {
        return (
          NOTIFICATION_KIND_META[a.kind].label.localeCompare(
            NOTIFICATION_KIND_META[b.kind].label,
            'en'
          ) || byDate
        );
      }
      return byDate;
    });
    return sorted;
  }, [dataset, unreadOnly, kinds, query, sort]);

  const paged = paginate(filtered, pageNum, pageSize);

  function toggleKind(kind: NotificationKind) {
    setKinds((prev) => {
      const next = new Set(prev);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
    setPageNum(1);
  }

  function handleSearch(value: string) {
    setSearch(value);
    setPageNum(1);
  }

  function handleMarkAllRead() {
    if (summary.unread === 0) {
      toast.info('Nothing to mark', 'Every alert is already read.');
      return;
    }
    const count = summary.unread;
    markAllRead();
    toast.success('Inbox cleared', `${pluralize(count, 'alert')} marked as read.`);
  }

  function handleOpen(notification: AdminNotification) {
    if (!notification.read) markRead(notification.id);
  }

  function handleMarkRead(id: string) {
    markRead(id);
    toast.info('Marked as read');
  }

  function handleDismiss(id: string) {
    dismiss(id);
    toast.info('Alert dismissed');
  }

  if (error) {
    return (
      <ErrorState
        title="Could not load notifications"
        description={error}
      />
    );
  }

  if (!ready || !dataset) {
    return <LoadingState label="Loading alerts…" />;
  }

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Notifications"
        description="Every alert that needs a merchant's attention — new orders, low stock, reviews and system events."
        actions={
          <ToolbarButton
            icon={<CheckIcon className="h-4 w-4" />}
            onClick={handleMarkAllRead}
            disabled={summary.unread === 0}
          >
            Mark all read
          </ToolbarButton>
        }
      />

      <CardGrid columns={4} className="mb-5">
        <StatCard label="Unread" value={formatNumber(summary.unread)} hint="awaiting review" />
        <StatCard label="Critical" value={formatNumber(summary.critical)} hint="needs action now" />
        <StatCard label="Warnings" value={formatNumber(summary.warning)} hint="worth a look" />
        <StatCard
          label="All alerts"
          value={formatNumber(summary.total)}
          hint={`${formatNumber(summary.info + summary.success)} informational`}
        />
      </CardGrid>

      <div className="mb-4">
        <Toolbar
          search={search}
          onSearchChange={handleSearch}
          searchPlaceholder="Search alerts…"
          count={filtered.length}
          countLabel="alerts"
          filters={
            <NotificationFilters
              kinds={kinds}
              kindOptions={kindOptions}
              onToggleKind={toggleKind}
              onClearKinds={() => {
                setKinds(new Set());
                setPageNum(1);
              }}
              unreadOnly={unreadOnly}
              onUnreadOnlyChange={(value) => {
                setUnreadOnly(value);
                setPageNum(1);
              }}
              sort={sort}
              onSortChange={(value) => {
                setSort(value);
                setPageNum(1);
              }}
            />
          }
        />
      </div>

      <NotificationList
        notifications={paged.rows}
        onOpen={handleOpen}
        onMarkRead={handleMarkRead}
        onDismiss={handleDismiss}
      />

      {filtered.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-lg border border-ink/10 bg-paper/80">
          <Pagination
            page={paged}
            onPageChange={setPageNum}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPageNum(1);
            }}
            className="border-t-0"
          />
        </div>
      )}
    </>
  );
}
