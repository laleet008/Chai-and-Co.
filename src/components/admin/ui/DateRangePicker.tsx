'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import {
  RANGE_PRESETS,
  RANGE_PRESET_LABELS,
  humanizeRange,
  type DateRange,
  type RangePreset
} from '@/lib/admin/date';

/**
 * Popover date-range control: quick presets on the left, manual from/to inputs
 * on the right. Emits both the preset (when one is chosen) and the concrete
 * range so callers can keep URL state in sync.
 */
export function DateRangePicker({
  range,
  preset,
  onPresetChange,
  onRangeChange,
  className,
  align = 'left'
}: {
  range: DateRange;
  preset: RangePreset;
  onPresetChange: (preset: RangePreset) => void;
  onRangeChange: (range: DateRange) => void;
  className?: string;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(range);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => setDraft(range), [range]);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-2 rounded-md border border-ink/15 bg-paper px-3 text-[12.5px] text-ink hover:border-ink/30 focus:outline-none focus:ring-2 focus:ring-gold/30"
      >
        <CalendarGlyph />
        <span className="tabular-nums">{humanizeRange(range)}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink/40" aria-hidden>
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date range"
          className={cn(
            'absolute z-30 mt-2 w-[320px] rounded-lg border border-ink/12 bg-paper p-3 shadow-[0_18px_50px_-16px_rgba(26,23,20,0.35)]',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          <p className="small-caps mb-2 text-[10px] tracking-[0.2em] text-ink/45">Quick ranges</p>
          <div className="grid grid-cols-2 gap-1.5">
            {RANGE_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  onPresetChange(p);
                  setOpen(false);
                }}
                className={cn(
                  'rounded-md px-3 py-2 text-left text-[12.5px] transition-colors',
                  preset === p
                    ? 'bg-ink text-paper'
                    : 'text-ink/70 hover:bg-ink/6'
                )}
              >
                {RANGE_PRESET_LABELS[p]}
              </button>
            ))}
          </div>

          <div className="mt-3 border-t border-ink/10 pt-3">
            <p className="small-caps mb-2 text-[10px] tracking-[0.2em] text-ink/45">Custom</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-ink/50">From</span>
                <input
                  type="date"
                  value={draft.from}
                  max={draft.to}
                  onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))}
                  className="rounded-md border border-ink/15 bg-paper px-2 py-1.5 text-[12.5px] focus:border-ink/40 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-ink/50">To</span>
                <input
                  type="date"
                  value={draft.to}
                  min={draft.from}
                  onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))}
                  className="rounded-md border border-ink/15 bg-paper px-2 py-1.5 text-[12.5px] focus:border-ink/40 focus:outline-none"
                />
              </label>
            </div>
            <button
              type="button"
              disabled={!draft.from || !draft.to}
              onClick={() => {
                onPresetChange('custom');
                onRangeChange(draft);
                setOpen(false);
              }}
              className="mt-3 w-full rounded-md bg-ink px-3 py-2 text-[12.5px] font-medium text-paper hover:bg-night disabled:opacity-40"
            >
              Apply range
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CalendarGlyph() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="text-ink/50"
      aria-hidden
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" strokeLinecap="round" />
    </svg>
  );
}
