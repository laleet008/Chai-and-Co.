'use client';

import { cn } from '@/lib/cn';
import { FilterChips, FilterSelect } from '@/components/admin/ui';
import type { NotificationKind } from '@/lib/admin/types';

export type NotificationSort = 'newest' | 'severity' | 'kind';

export const NOTIFICATION_SORT_OPTIONS: {
  value: NotificationSort;
  label: string;
}[] = [
  { value: 'newest', label: 'Sort · Newest' },
  { value: 'severity', label: 'Sort · Severity' },
  { value: 'kind', label: 'Sort · Type' }
];

export function NotificationFilters({
  kinds,
  kindOptions,
  onToggleKind,
  onClearKinds,
  unreadOnly,
  onUnreadOnlyChange,
  sort,
  onSortChange
}: {
  kinds: Set<NotificationKind>;
  kindOptions: { value: NotificationKind; label: string; count?: number }[];
  onToggleKind: (kind: NotificationKind) => void;
  onClearKinds: () => void;
  unreadOnly: boolean;
  onUnreadOnlyChange: (value: boolean) => void;
  sort: NotificationSort;
  onSortChange: (sort: NotificationSort) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterChips
        label="Type"
        options={kindOptions}
        selected={kinds}
        onToggle={onToggleKind}
        onClear={onClearKinds}
      />
      <button
        type="button"
        aria-pressed={unreadOnly}
        onClick={() => onUnreadOnlyChange(!unreadOnly)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] transition-colors',
          unreadOnly
            ? 'border-clay/40 bg-clay/8 text-clay'
            : 'border-ink/12 text-ink/60 hover:border-ink/25 hover:text-ink'
        )}
      >
        Unread only
      </button>
      <FilterSelect
        label="Sort notifications"
        value={sort}
        onChange={onSortChange}
        options={NOTIFICATION_SORT_OPTIONS.map((o) => ({
          value: o.value,
          label: o.label
        }))}
      />
    </div>
  );
}
