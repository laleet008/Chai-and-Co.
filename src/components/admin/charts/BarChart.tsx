'use client';

import { useMemo, useState } from 'react';
import {
  axisNumber,
  barPath,
  innerSize,
  linearScale,
  niceBounds,
  ticks as buildTicks,
  type Margin
} from './chart-utils';
import {
  ChartFrame,
  ChartTooltip,
  type LegendItem,
  type TooltipRow
} from './ChartFrame';
import { useChartSize } from './useChartSize';

export type BarSeries = {
  id: string;
  label: string;
  color: string;
  values: number[];
};

export type BarChartProps = {
  series: BarSeries[];
  labels: string[];
  height?: number;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  stacked?: boolean;
  horizontal?: boolean;
  valueFormat?: (value: number) => string;
  tooltipFormat?: (value: number) => string;
  showGrid?: boolean;
  showLegend?: boolean;
  yTicks?: number;
  barRadius?: number;
  className?: string;
  loading?: boolean;
  colorBy?: string[];
};

const DEFAULT_MARGIN: Margin = { top: 14, right: 16, bottom: 28, left: 46 };

export function BarChart({
  series,
  labels,
  height = 280,
  title,
  subtitle,
  eyebrow,
  actions,
  stacked = false,
  valueFormat = axisNumber,
  tooltipFormat,
  showGrid = true,
  showLegend = true,
  yTicks = 5,
  barRadius = 3,
  className,
  loading,
  colorBy
}: BarChartProps) {
  const { ref, width } = useChartSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const margin = DEFAULT_MARGIN;
  const inner = innerSize(width, height, margin);
  const fmtTooltip = tooltipFormat ?? valueFormat;

  const geometry = useMemo(() => {
    const count = labels.length;
    const totals = labels.map((_, i) =>
      series.reduce((s, ser) => s + (ser.values[i] ?? 0), 0)
    );
    const maxValue = stacked
      ? Math.max(...totals, 0)
      : Math.max(0, ...series.flatMap((s) => s.values));
    const bounds = niceBounds(0, maxValue, yTicks);
    const y = linearScale([bounds.min, bounds.max], [inner.bottom, inner.top]);

    const groupWidth = count > 0 ? inner.width / count : inner.width;
    const innerPad = Math.min(14, groupWidth * 0.18);
    const usable = groupWidth - innerPad;
    const seriesCount = Math.max(1, series.length);
    const barWidth = stacked ? usable * 0.62 : usable / seriesCount;
    const groupOffset =
      (groupWidth - (stacked ? barWidth : barWidth * seriesCount)) / 2;

    const bars: {
      x: number;
      y: number;
      w: number;
      h: number;
      color: string;
      seriesIndex: number;
      groupIndex: number;
    }[] = [];

    labels.forEach((_, gi) => {
      const gx = inner.left + gi * groupWidth + groupOffset;
      if (stacked) {
        let cursor = inner.bottom;
        series.forEach((s, si) => {
          const value = s.values[gi] ?? 0;
          const barH = Math.max(0, y.map(0) - y.map(value));
          const yPos = cursor - barH;
          if (value > 0) {
            bars.push({
              x: gx,
              y: yPos,
              w: barWidth,
              h: barH,
              color: colorBy?.[gi] ?? s.color,
              seriesIndex: si,
              groupIndex: gi
            });
          }
          cursor -= barH;
        });
      } else {
        series.forEach((s, si) => {
          const value = s.values[gi] ?? 0;
          const barH = Math.max(0, y.map(0) - y.map(value));
          bars.push({
            x: gx + si * barWidth,
            y: y.map(value),
            w: barWidth,
            h: barH,
            color: colorBy?.[gi] ?? s.color,
            seriesIndex: si,
            groupIndex: gi
          });
        });
      }
    });

    return {
      y,
      ys: buildTicks(bounds.min, bounds.max, bounds.step),
      bars,
      groupWidth
    };
  }, [
    series,
    labels,
    stacked,
    inner.left,
    inner.width,
    inner.top,
    inner.bottom,
    yTicks,
    colorBy
  ]);

  const legend: LegendItem[] | undefined =
    showLegend && !colorBy
      ? series.map((s) => ({ label: s.label, color: s.color }))
      : undefined;

  const tooltipRows: TooltipRow[] =
    hover !== null
      ? series.map((s) => ({
          label: s.label,
          value: fmtTooltip(s.values[hover] ?? 0),
          color: colorBy?.[hover] ?? s.color
        }))
      : [];

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      actions={actions}
      legend={legend}
      loading={loading}
      empty={!loading && geometry.bars.every((b) => b.h <= 0)}
      height={height}
      className={className}
    >
      <div ref={ref} className="relative w-full" style={{ height }}>
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={title ?? 'Bar chart'}
          className="overflow-visible"
          onMouseLeave={() => setHover(null)}
        >
          {showGrid &&
            geometry.ys.map((tick) => (
              <line
                key={`grid-${tick}`}
                x1={inner.left}
                x2={inner.right}
                y1={geometry.y.map(tick)}
                y2={geometry.y.map(tick)}
                stroke="#1A1714"
                strokeOpacity={0.06}
              />
            ))}

          {geometry.ys.map((tick) => (
            <text
              key={`ylab-${tick}`}
              x={inner.left - 8}
              y={geometry.y.map(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-ink/40"
              style={{ fontSize: 10, fontVariantNumeric: 'tabular-nums' }}
            >
              {valueFormat(tick)}
            </text>
          ))}

          {geometry.bars.map((bar, i) => (
            <g key={i}>
              <path
                d={barPath(bar.x, bar.y, bar.w, bar.h, barRadius)}
                fill={bar.color}
                opacity={hover === null || hover === bar.groupIndex ? 1 : 0.45}
                className="transition-opacity"
              />
            </g>
          ))}

          {/* hover hit areas */}
          {labels.map((label, gi) => (
            <rect
              key={`hit-${gi}`}
              x={inner.left + gi * geometry.groupWidth}
              y={inner.top}
              width={geometry.groupWidth}
              height={inner.height}
              fill="transparent"
              onMouseEnter={() => setHover(gi)}
            />
          ))}

          {labels.map((label, i) =>
            i % Math.max(1, Math.ceil(labels.length / 10)) === 0 ? (
              <text
                key={`xlab-${label}-${i}`}
                x={
                  inner.left + i * geometry.groupWidth + geometry.groupWidth / 2
                }
                y={height - 8}
                textAnchor="middle"
                className="fill-ink/40"
                style={{ fontSize: 10 }}
              >
                {label}
              </text>
            ) : null
          )}
        </svg>

        {hover !== null && (
          <ChartTooltip
            visible
            x={
              inner.left + hover * geometry.groupWidth + geometry.groupWidth / 2
            }
            y={margin.top}
            title={labels[hover] ?? ''}
            rows={tooltipRows}
            containerWidth={width}
          />
        )}
      </div>
    </ChartFrame>
  );
}
