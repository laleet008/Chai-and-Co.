'use client';

/**
 * Shared chrome for every chart: an optional header with title/subtitle, a
 * legend, loading + empty states, and a floating tooltip. Keeping this in one
 * place means each chart component only worries about its own geometry.
 */

import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { CHART_SERIES_COLORS } from '@/lib/admin/constants';
import { Skeleton } from '../ui/Skeleton';

export type LegendItem = {
  label: string;
  color: string;
  value?: string;
};

export type ChartFrameProps = {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: ReactNode;
  legend?: LegendItem[];
  loading?: boolean;
  empty?: boolean;
  emptyMessage?: string;
  height?: number;
  className?: string;
  children: ReactNode;
};

export function ChartFrame({
  title,
  subtitle,
  eyebrow,
  actions,
  legend,
  loading,
  empty,
  emptyMessage = 'No data in the selected range.',
  height = 280,
  className,
  children
}: ChartFrameProps) {
  return (
    <section
      className={cn(
        'rounded-lg border border-ink/10 bg-paper/80 flex flex-col',
        className
      )}
    >
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
          <div className="min-w-0">
            {eyebrow && (
              <p className="small-caps text-[10px] tracking-[0.24em] text-ink/45 mb-1">
                {eyebrow}
              </p>
            )}
            {title && (
              <h3 className="font-serif text-lg tracking-tight text-ink truncate">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-[12px] text-ink/55 mt-0.5">{subtitle}</p>
            )}
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </header>
      )}

      {legend && legend.length > 0 && (
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 pb-2">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span
                className="inline-block w-2.5 h-2.5 rounded-[3px]"
                style={{ background: item.color }}
                aria-hidden
              />
              <span className="text-[11px] text-ink/65">{item.label}</span>
              {item.value && (
                <span className="text-[11px] font-medium text-ink/85 tabular-nums">
                  {item.value}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="relative flex-1 px-2 pb-3" style={{ minHeight: height }}>
        {loading ? (
          <ChartSkeleton height={height} />
        ) : empty ? (
          <EmptyChart height={height} message={emptyMessage} />
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export function ChartSkeleton({ height }: { height: number }) {
  return (
    <div className="px-4 py-2" style={{ height }}>
      <div className="flex items-end gap-2 h-full pb-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton
            key={i}
            className="flex-1 rounded-t"
            style={{ height: `${30 + ((i * 37) % 60)}%` }}
          />
        ))}
      </div>
      <Skeleton className="h-2 w-24 mt-2 mx-auto" />
    </div>
  );
}

export function EmptyChart({
  height,
  message
}: {
  height: number;
  message: string;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 text-center"
      style={{ height }}
    >
      <svg viewBox="0 0 48 48" className="w-10 h-10 text-ink/20" aria-hidden>
        <path
          d="M6 36 L16 24 L24 30 L34 14 L42 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="24" r="2" fill="currentColor" />
        <circle cx="34" cy="14" r="2" fill="currentColor" />
      </svg>
      <p className="text-[12px] text-ink/45 max-w-[220px]">{message}</p>
    </div>
  );
}

export type TooltipRow = {
  label: string;
  value: string;
  color?: string;
};

/** Floating tooltip positioned in chart-relative coordinates. */
export function ChartTooltip({
  x,
  y,
  title,
  rows,
  containerWidth,
  visible
}: {
  x: number;
  y: number;
  title: string;
  rows: TooltipRow[];
  containerWidth: number;
  visible: boolean;
}) {
  const flip = x > containerWidth - 160;
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.12 }}
          className="pointer-events-none absolute z-20 min-w-[140px] rounded-md border border-ink/10 bg-ink/95 px-3 py-2 text-paper shadow-lg backdrop-blur"
          style={{
            left: flip ? x - 12 : x + 12,
            top: y,
            transform: flip ? 'translateX(-100%)' : 'none'
          }}
          role="tooltip"
        >
          <p className="text-[11px] font-medium text-paper/70 mb-1">{title}</p>
          <ul className="space-y-0.5">
            {rows.map((row) => (
              <li
                key={row.label}
                className="flex items-center justify-between gap-3 text-[11px]"
              >
                <span className="flex items-center gap-1.5 text-paper/80">
                  {row.color && (
                    <span
                      className="inline-block w-2 h-2 rounded-full"
                      style={{ background: row.color }}
                      aria-hidden
                    />
                  )}
                  {row.label}
                </span>
                <span className="font-medium tabular-nums">{row.value}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function seriesColor(index: number): string {
  return CHART_SERIES_COLORS[index % CHART_SERIES_COLORS.length]!;
}
