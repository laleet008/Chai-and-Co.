'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';
import { mix, withAlpha } from './chart-utils';
import { ChartFrame } from './ChartFrame';
import type { HeatmapCell } from '@/lib/admin/analytics';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const HOUR_LABELS = Array.from({ length: 24 }, (_, h) => {
  if (h === 0) return '12a';
  if (h === 12) return '12p';
  return h < 12 ? `${h}a` : `${h - 12}p`;
});

export function HourHeatmap({
  cells,
  title = 'Orders by day & hour',
  subtitle,
  eyebrow,
  actions,
  baseColor = '#B3541E',
  valueFormat = (v: number) => String(Math.round(v)),
  className,
  loading
}: {
  cells: HeatmapCell[];
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  baseColor?: string;
  valueFormat?: (value: number) => string;
  className?: string;
  loading?: boolean;
}) {
  const [hover, setHover] = useState<HeatmapCell | null>(null);
  const max = Math.max(...cells.map((c) => c.value), 1);

  const intensity = (value: number) => {
    const t = value / max;
    if (t === 0) return withAlpha('#1A1714', 0.04);
    return mix('#EDE6D8', baseColor, Math.min(1, 0.25 + t * 0.75));
  };

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      actions={actions}
      loading={loading}
      height={220}
      className={className}
    >
      <div className="px-3 pb-2">
        <div className="flex">
          <div className="w-9 shrink-0" />
          <div className="grid flex-1 grid-cols-[repeat(24,minmax(0,1fr))] gap-[2px]">
            {HOUR_LABELS.map((label, h) => (
              <span
                key={label}
                className={cn(
                  'text-[8px] text-center text-ink/35',
                  h % 3 === 0 ? '' : 'opacity-0'
                )}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        {WEEKDAYS.map((day, w) => (
          <div key={day} className="flex items-center mt-[2px]">
            <span className="w-9 shrink-0 text-[10px] text-ink/45 pr-2">{day}</span>
            <div className="grid flex-1 grid-cols-[repeat(24,minmax(0,1fr))] gap-[2px]">
              {Array.from({ length: 24 }, (_, h) => {
                const cell = cells[w * 24 + h] ?? {
                  weekday: w,
                  hour: h,
                  value: 0,
                  count: 0
                };
                return (
                  <button
                    key={h}
                    type="button"
                    aria-label={`${day} ${HOUR_LABELS[h]}: ${cell.count} orders`}
                    onMouseEnter={() => setHover(cell)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(cell)}
                    onBlur={() => setHover(null)}
                    className="h-4 rounded-[3px] outline-offset-1 transition-transform hover:scale-110 hover:z-10"
                    style={{ background: intensity(cell.value) }}
                  />
                );
              })}
            </div>
          </div>
        ))}

        <div className="flex items-center justify-between mt-3 pl-9">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-ink/40">Less</span>
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <span
                key={t}
                className="h-3 w-3 rounded-[2px]"
                style={{ background: intensity(t * max) }}
              />
            ))}
            <span className="text-[10px] text-ink/40">More</span>
          </div>
          <span className="text-[11px] text-ink/55 tabular-nums h-4">
            {hover
              ? `${WEEKDAYS[hover.weekday]} ${HOUR_LABELS[hover.hour]} · ${valueFormat(hover.value)} · ${hover.count} orders`
              : 'Hover a block for detail'}
          </span>
        </div>
      </div>
    </ChartFrame>
  );
}
