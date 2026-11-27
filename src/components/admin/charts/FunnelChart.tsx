'use client';

import { cn } from '@/lib/cn';
import { withAlpha } from './chart-utils';
import { ChartFrame } from './ChartFrame';
import type { FunnelStep } from '@/lib/admin/analytics';

/**
 * Conversion funnel for the storefront and the fulfilment pipeline. Horizontal
 * trapezoid steps with per-stage conversion percentages.
 */
export function FunnelChart({
  steps,
  title,
  subtitle,
  eyebrow,
  actions,
  color = '#B3541E',
  valueFormat = (v: number) => String(Math.round(v)),
  className,
  loading
}: {
  steps: FunnelStep[] | { label: string; count: number }[];
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  color?: string;
  valueFormat?: (value: number) => string;
  className?: string;
  loading?: boolean;
}) {
  const peak = Math.max(...steps.map((s) => s.count), 1);
  const first = steps[0]?.count ?? 0;

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      actions={actions}
      loading={loading}
      empty={!loading && steps.length === 0}
      height={Math.max(200, steps.length * 56)}
      className={className}
    >
      <ul className="space-y-1.5 px-3 pb-2">
        {steps.map((step, i) => {
          const width = peak ? Math.max(8, (step.count / peak) * 100) : 0;
          const dropoff = i > 0 ? steps[i - 1]!.count - step.count : 0;
          const conversion =
            i === 0
              ? 100
              : steps[i - 1]!.count
                ? (step.count / steps[i - 1]!.count) * 100
                : 0;
          const overall = first ? (step.count / first) * 100 : 0;
          return (
            <li key={step.label} className="group">
              <div className="flex items-center justify-between gap-3 mb-1">
                <span className="text-[12px] text-ink/70">{step.label}</span>
                <span className="flex items-center gap-2 text-[11px] tabular-nums">
                  <span className="font-medium text-ink">{valueFormat(step.count)}</span>
                  {i > 0 && (
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.5 text-[10px]',
                        conversion >= 70
                          ? 'bg-jade/12 text-jade'
                          : conversion >= 40
                            ? 'bg-gold/18 text-[#7a6208]'
                            : 'bg-[#a6461f]/12 text-[#8a3413]'
                      )}
                    >
                      {conversion.toFixed(0)}%
                    </span>
                  )}
                </span>
              </div>
              <div className="relative h-8 rounded-md overflow-hidden bg-ink/4">
                <div
                  className="absolute inset-y-0 left-0 flex items-center justify-end pr-2 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{
                    width: `${width}%`,
                    background: `linear-gradient(90deg, ${withAlpha(color, 0.85)} 0%, ${withAlpha(color, 0.45)} 100%)`
                  }}
                >
                  <span className="text-[10px] font-medium text-paper/90 tabular-nums">
                    {overall.toFixed(0)}%
                  </span>
                </div>
              </div>
              {i > 0 && dropoff > 0 && (
                <p className="mt-0.5 text-[10.5px] text-ink/40">
                  −{valueFormat(dropoff)} from previous step
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </ChartFrame>
  );
}
