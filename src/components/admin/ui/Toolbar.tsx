'use client';

import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';
import { SearchIcon } from '@/components/ui/Icons';

/**
 * List-page toolbar: a search box, declarative filter slots, a result count and
 * a right-aligned action cluster. Sticky on scroll for long tables.
 */
export function Toolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search…',
  filters,
  actions,
  count,
  countLabel,
  className,
  sticky
}: {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  actions?: ReactNode;
  count?: number;
  countLabel?: string;
  className?: string;
  sticky?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-ink/10 bg-paper/80 p-3',
        sticky && 'sticky top-14 z-20 backdrop-blur',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {onSearchChange !== undefined && (
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
            <input
              type="search"
              value={search ?? ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 w-full rounded-md border border-ink/15 bg-paper pl-9 pr-3 text-[13px] text-ink placeholder:text-ink/35 focus:border-ink/40 focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
        )}
        {filters}
        <div className="ml-auto flex items-center gap-2">
          {count !== undefined && (
            <span className="hidden text-[12px] text-ink/50 tabular-nums sm:inline">
              {count.toLocaleString('en-NP')} {countLabel ?? 'results'}
            </span>
          )}
          {actions}
        </div>
      </div>
    </div>
  );
}

/** A labelled dropdown filter used inside the toolbar. */
export function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  className
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  className?: string;
}) {
  return (
    <label className={cn('relative inline-flex items-center', className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-9 cursor-pointer appearance-none rounded-md border border-ink/15 bg-paper pl-3 pr-8 text-[12.5px] text-ink focus:border-ink/40 focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
            {opt.count !== undefined ? ` (${opt.count})` : ''}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-ink/40"
        viewBox="0 0 12 12"
        aria-hidden
      >
        <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </label>
  );
}

/** Multi-select chip filter row. */
export function FilterChips<T extends string>({
  options,
  selected,
  onToggle,
  onClear,
  label
}: {
  options: { value: T; label: string; count?: number }[];
  selected: Set<T>;
  onToggle: (value: T) => void;
  onClear?: () => void;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {label && (
        <span className="text-[10.5px] uppercase tracking-[0.1em] text-ink/45 mr-1">
          {label}
        </span>
      )}
      {options.map((opt) => {
        const active = selected.has(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(opt.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] transition-colors',
              active
                ? 'border-clay/40 bg-clay/8 text-clay'
                : 'border-ink/12 text-ink/60 hover:border-ink/25 hover:text-ink'
            )}
          >
            {opt.label}
            {opt.count !== undefined && (
              <span className="tabular-nums opacity-60">{opt.count}</span>
            )}
          </button>
        );
      })}
      {onClear && selected.size > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="ml-1 text-[11.5px] text-ink/45 underline-offset-2 hover:text-ink hover:underline"
        >
          Clear
        </button>
      )}
    </div>
  );
}

/** Toolbar ghost button used for export / column / density actions. */
export function ToolbarButton({
  children,
  onClick,
  icon,
  active,
  disabled,
  title
}: {
  children: ReactNode;
  onClick?: () => void;
  icon?: ReactNode;
  active?: boolean;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[12.5px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed',
        active
          ? 'border-ink/30 bg-ink/6 text-ink'
          : 'border-ink/15 text-ink/70 hover:border-ink/30 hover:text-ink'
      )}
    >
      {icon}
      {children}
    </button>
  );
}
