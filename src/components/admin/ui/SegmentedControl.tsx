'use client';

import { cn } from '@/lib/cn';

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  count?: number;
};

/** Pill segmented control — used for range presets, view toggles and tabs. */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  size = 'md',
  className,
  ariaLabel
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  size?: 'sm' | 'md';
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center rounded-md border border-ink/12 bg-cream/50 p-0.5',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[5px] font-medium transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
              size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-[12px]',
              active
                ? 'bg-paper text-ink shadow-sm'
                : 'text-ink/55 hover:text-ink'
            )}
          >
            {opt.label}
            {opt.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 text-[10px] tabular-nums',
                  active ? 'bg-ink/8 text-ink/70' : 'bg-ink/5 text-ink/45'
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Underline tab bar for switching panels inside a page. */
export function TabBar<T extends string>({
  value,
  onChange,
  tabs,
  className
}: {
  value: T;
  onChange: (value: T) => void;
  tabs: { value: T; label: string; count?: number }[];
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn('flex items-center gap-5 border-b border-ink/10 overflow-x-auto', className)}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              'relative -mb-px whitespace-nowrap border-b-2 pb-2.5 pt-1 text-[13px] transition-colors',
              active
                ? 'border-clay text-ink font-medium'
                : 'border-transparent text-ink/50 hover:text-ink/75'
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="ml-1.5 rounded-full bg-ink/6 px-1.5 text-[10px] tabular-nums text-ink/55">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
