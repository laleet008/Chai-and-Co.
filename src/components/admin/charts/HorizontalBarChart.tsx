'use client';

import { cn } from '@/lib/cn';
import { withAlpha } from './chart-utils';
import { ChartFrame } from './ChartFrame';

export type RankedDatum = {
  label: string;
  value: number;
  color?: string;
  secondary?: string;
  href?: string;
};

/**
 * Ranked horizontal bars — the workhorse for "top N" lists (products,
 * districts, referrers). Deliberately HTML-based so labels can wrap and
 * truncate cleanly, with the bar drawn as a gradient-filled track.
 */
export function HorizontalBarChart({
  data,
  title,
  subtitle,
  eyebrow,
  actions,
  valueFormat = (v: number) => String(Math.round(v)),
  max,
  barColor = '#B3541E',
  showRank = false,
  className,
  loading,
  emptyMessage
}: {
  data: RankedDatum[];
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  valueFormat?: (value: number) => string;
  max?: number;
  barColor?: string;
  showRank?: boolean;
  className?: string;
  loading?: boolean;
  emptyMessage?: string;
}) {
  const peak = max ?? Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      actions={actions}
      loading={loading}
      empty={!loading && data.length === 0}
      emptyMessage={emptyMessage}
      height={240}
      className={className}
    >
      <ul className="space-y-2.5 px-3 pb-2">
        {data.map((d, i) => {
          const color = d.color ?? barColor;
          const width = peak ? (d.value / peak) * 100 : 0;
          const share = total ? (d.value / total) * 100 : 0;
          const Row = d.href ? 'a' : 'div';
          return (
            <li key={`${d.label}-${i}`}>
              <Row
                {...(d.href ? { href: d.href } : {})}
                className={cn(
                  'block group',
                  d.href && 'cursor-pointer'
                )}
              >
                <div className="flex items-baseline justify-between gap-3 mb-1">
                  <span className="flex items-center gap-2 min-w-0">
                    {showRank && (
                      <span className="text-[10px] tabular-nums text-ink/35 w-4 shrink-0">
                        {i + 1}
                      </span>
                    )}
                    <span className="text-[12.5px] text-ink/80 truncate">{d.label}</span>
                  </span>
                  <span className="flex items-baseline gap-2 shrink-0">
                    {d.secondary && (
                      <span className="text-[11px] text-ink/40">{d.secondary}</span>
                    )}
                    <span className="text-[12.5px] font-medium tabular-nums text-ink">
                      {valueFormat(d.value)}
                    </span>
                  </span>
                </div>
                <div className="relative h-2 rounded-full bg-ink/6 overflow-hidden">
                  <span
                    className="absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{
                      width: `${width}%`,
                      background: `linear-gradient(90deg, ${color} 0%, ${withAlpha(color, 0.6)} 100%)`
                    }}
                  />
                </div>
                {total > 0 && (
                  <span className="sr-only">{share.toFixed(1)} percent of total</span>
                )}
              </Row>
            </li>
          );
        })}
      </ul>
    </ChartFrame>
  );
}
