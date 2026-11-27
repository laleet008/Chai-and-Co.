'use client';

import { mix, withAlpha } from './chart-utils';
import { ChartFrame } from './ChartFrame';
import type { CohortRow } from '@/lib/admin/analytics';
import { MONTH_NAMES } from '@/lib/admin/date';

/**
 * Retention cohort matrix — rows are acquisition months, columns are months
 * since first order, and each cell is shaded by the retained percentage.
 */
export function CohortGrid({
  rows,
  title = 'Customer retention',
  subtitle,
  eyebrow,
  actions,
  color = '#4F6F52',
  className,
  loading
}: {
  rows: CohortRow[];
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  color?: string;
  className?: string;
  loading?: boolean;
}) {
  const columns = Math.max(...rows.map((r) => r.retention.length), 0);

  const shade = (pct: number) => {
    if (pct <= 0) return withAlpha('#1A1714', 0.04);
    return mix('#EDE6D8', color, Math.min(1, 0.2 + (pct / 100) * 0.8));
  };

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      actions={actions}
      loading={loading}
      empty={!loading && rows.length === 0}
      height={Math.max(180, rows.length * 30 + 40)}
      className={className}
    >
      <div className="overflow-x-auto px-3 pb-3">
        <table className="w-full border-separate border-spacing-[2px] text-[10.5px]">
          <thead>
            <tr>
              <th className="pr-3 text-left font-normal text-ink/45">Cohort</th>
              <th className="pr-3 text-right font-normal text-ink/45">Size</th>
              {Array.from({ length: columns }).map((_, i) => (
                <th key={i} className="text-center font-normal text-ink/45">
                  M{i}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.cohort}>
                <td className="pr-3 whitespace-nowrap text-ink/70">{row.label}</td>
                <td className="pr-3 text-right tabular-nums text-ink/60">{row.size}</td>
                {Array.from({ length: columns }).map((_, i) => {
                  const pct = row.retention[i];
                  if (pct === undefined) {
                    return <td key={i} className="h-6 rounded bg-ink/[0.02]" />;
                  }
                  const dark = pct > 55;
                  return (
                    <td
                      key={i}
                      className="h-6 min-w-[34px] rounded text-center tabular-nums transition-transform hover:scale-105"
                      style={{
                        background: shade(pct),
                        color: dark ? '#F4F0E8' : '#1A1714'
                      }}
                      title={`${row.label} · M${i}: ${pct.toFixed(1)}%`}
                    >
                      {pct === 0 ? '·' : `${Math.round(pct)}%`}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartFrame>
  );
}

/** Month-over-month mini bar strip used inside report cards. */
export function MonthStrip({
  values,
  labels,
  color = '#B3541E'
}: {
  values: number[];
  labels?: string[];
  color?: string;
}) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex items-end gap-1 h-16">
      {values.map((v, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <div
            className="w-full rounded-t"
            style={{
              height: `${Math.max(2, (v / max) * 100)}%`,
              background: color
            }}
            title={`${labels?.[i] ?? i}: ${v}`}
          />
          {labels && (
            <span className="text-[8px] text-ink/35">
              {MONTH_NAMES[Number(labels[i]?.split('-')[1]) - 1] ?? ''}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
