'use client';

import { useMemo, useState } from 'react';
import { cn } from '@/lib/cn';
import { angleSegments, donutSegment, polar } from './chart-utils';
import { ChartFrame } from './ChartFrame';

export type DonutDatum = {
  label: string;
  value: number;
  color: string;
};

export function DonutChart({
  data,
  title,
  subtitle,
  eyebrow,
  actions,
  size = 200,
  thickness = 26,
  centerLabel,
  centerValue,
  valueFormat = (v: number) => String(Math.round(v)),
  legendFormat,
  className,
  loading
}: {
  data: DonutDatum[];
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  valueFormat?: (value: number) => string;
  legendFormat?: (value: number, datum: DonutDatum) => string;
  className?: string;
  loading?: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);

  const total = useMemo(
    () => data.reduce((s, d) => s + d.value, 0),
    [data]
  );

  const segments = useMemo(
    () => angleSegments(data.map((d) => d.value)),
    [data]
  );

  const radius = size / 2;
  const innerRadius = radius - thickness;

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      actions={actions}
      loading={loading}
      empty={!loading && total <= 0}
      height={size}
      className={className}
    >
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-center sm:gap-8 py-2">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} role="img" aria-label={title ?? 'Donut chart'}>
            <circle
              cx={radius}
              cy={radius}
              r={innerRadius + thickness / 2}
              fill="none"
              stroke="#1A1714"
              strokeOpacity={0.05}
              strokeWidth={thickness}
            />
            {data.map((d, i) => {
              const seg = segments[i]!;
              if (seg.fraction <= 0) return null;
              const isHover = hover === i;
              const midAngle = (seg.start + seg.end) / 2;
              const pop = isHover ? polar(0, 0, 4, midAngle) : { x: 0, y: 0 };
              return (
                <path
                  key={d.label}
                  d={donutSegment(
                    radius + pop.x,
                    radius + pop.y,
                    radius - 1,
                    innerRadius + 1,
                    seg.start,
                    seg.end
                  )}
                  fill={d.color}
                  opacity={hover === null || isHover ? 1 : 0.42}
                  stroke="#F4F0E8"
                  strokeWidth={1.5}
                  className="transition-opacity cursor-pointer"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                >
                  <title>{`${d.label}: ${valueFormat(d.value)}`}</title>
                </path>
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-serif text-2xl leading-none text-ink tabular-nums">
              {hover !== null
                ? valueFormat(data[hover]!.value)
                : centerValue ?? valueFormat(total)}
            </span>
            <span className="mt-1 text-[10px] uppercase tracking-[0.14em] text-ink/45 max-w-[70%] truncate">
              {hover !== null ? data[hover]!.label : centerLabel ?? 'Total'}
            </span>
          </div>
        </div>

        <ul className="w-full max-w-[220px] space-y-1.5">
          {data.map((d, i) => {
            const pct = total ? (d.value / total) * 100 : 0;
            return (
              <li
                key={d.label}
                className={cn(
                  'flex items-center justify-between gap-3 rounded px-1.5 py-1 text-[12px] transition-colors',
                  hover === i ? 'bg-ink/5' : ''
                )}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]"
                    style={{ background: d.color }}
                    aria-hidden
                  />
                  <span className="truncate text-ink/75 capitalize">{d.label}</span>
                </span>
                <span className="shrink-0 tabular-nums text-ink/60">
                  {legendFormat ? legendFormat(d.value, d) : `${pct.toFixed(0)}%`}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </ChartFrame>
  );
}
