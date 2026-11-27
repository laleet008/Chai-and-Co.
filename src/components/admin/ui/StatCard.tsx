'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { formatDelta } from '@/lib/admin/format';
import { Sparkline } from '../charts/Sparkline';

export type StatTrend = 'up' | 'down' | 'flat';

const TREND_TONE: Record<StatTrend, string> = {
  up: 'text-jade',
  down: 'text-[#8a3413]',
  flat: 'text-ink/45'
};

/** Derive a trend direction from a percentage delta. */
export function trendFromDelta(delta: number, epsilon = 0.05): StatTrend {
  if (delta > epsilon) return 'up';
  if (delta < -epsilon) return 'down';
  return 'flat';
}

export type StatCardProps = {
  label: string;
  value: string;
  /** Percentage change vs the comparison period. */
  delta?: number;
  /** When true, a negative delta is "good" (e.g. refund rate). */
  invertDelta?: boolean;
  hint?: string;
  sparkline?: number[];
  sparklineColor?: string;
  icon?: ReactNode;
  suffix?: ReactNode;
  className?: string;
  loading?: boolean;
};

export function StatCard({
  label,
  value,
  delta,
  invertDelta = false,
  hint,
  sparkline,
  sparklineColor = '#B3541E',
  icon,
  suffix,
  className,
  loading
}: StatCardProps) {
  const trend = delta === undefined ? 'flat' : trendFromDelta(delta);
  const good = invertDelta ? trend === 'down' : trend === 'up';
  const bad = invertDelta ? trend === 'up' : trend === 'down';
  const deltaTone = delta === undefined ? 'flat' : good ? 'up' : bad ? 'down' : 'flat';

  return (
    <article
      className={cn(
        'group relative rounded-lg border border-ink/10 bg-paper/80 p-4 transition-colors hover:border-ink/20',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="small-caps text-[10px] tracking-[0.2em] text-ink/45">
          {label}
        </p>
        {icon && <span className="text-ink/35 shrink-0">{icon}</span>}
      </div>

      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {loading ? (
            <span className="block h-8 w-24 rounded bg-ink/8 animate-pulse" />
          ) : (
            <p className="font-serif text-[26px] leading-none tracking-tight text-ink tabular-nums truncate">
              {value}
            </p>
          )}
          {suffix && <div className="mt-1">{suffix}</div>}
        </div>
        {sparkline && sparkline.length > 1 && !loading && (
          <div className="shrink-0 opacity-90 group-hover:opacity-100 transition-opacity">
            <Sparkline values={sparkline} color={sparklineColor} width={84} height={30} />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        {delta !== undefined ? (
          <span
            className={cn(
              'inline-flex items-center gap-1 text-[11.5px] font-medium tabular-nums',
              TREND_TONE[deltaTone]
            )}
          >
            <TrendArrow trend={trend} />
            {formatDelta(delta)}
          </span>
        ) : (
          <span className="text-[11.5px] text-ink/35">—</span>
        )}
        {hint && <span className="text-[11px] text-ink/45 truncate">{hint}</span>}
      </div>
    </article>
  );
}

function TrendArrow({ trend }: { trend: StatTrend }) {
  if (trend === 'flat') {
    return (
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
        <path d="M1 5h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  const up = trend === 'up';
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      aria-hidden
      style={{ transform: up ? 'none' : 'rotate(180deg)' }}
    >
      <path
        d="M5 8V2M5 2L2 5M5 2l3 3"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/** Compact KPI used in dense strips / report headers. */
export function MiniStat({
  label,
  value,
  delta,
  invertDelta
}: {
  label: string;
  value: string;
  delta?: number;
  invertDelta?: boolean;
}) {
  const trend = delta === undefined ? 'flat' : trendFromDelta(delta);
  const good = invertDelta ? trend === 'down' : trend === 'up';
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] uppercase tracking-[0.12em] text-ink/45">
        {label}
      </span>
      <span className="text-[15px] font-medium tabular-nums text-ink">{value}</span>
      {delta !== undefined && (
        <span
          className={cn(
            'text-[10.5px] tabular-nums',
            good ? 'text-jade' : 'text-ink/45'
          )}
        >
          {formatDelta(delta)}
        </span>
      )}
    </div>
  );
}
