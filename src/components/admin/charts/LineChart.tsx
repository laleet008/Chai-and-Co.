'use client';

import { useMemo, useRef, useState } from 'react';
import {
  areaPath,
  axisNumber,
  innerSize,
  linearScale,
  linePath,
  nearestIndex,
  niceBounds,
  sampleX,
  smoothPath,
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

export type LineSeries = {
  id: string;
  label: string;
  color: string;
  values: number[];
  area?: boolean;
  dashed?: boolean;
  /** Stack index for ordered rendering (higher draws later). */
  z?: number;
};

export type LineChartProps = {
  series: LineSeries[];
  labels: string[];
  height?: number;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  valueFormat?: (value: number) => string;
  tooltipFormat?: (value: number) => string;
  curve?: 'linear' | 'smooth';
  showGrid?: boolean;
  showLegend?: boolean;
  yTicks?: number;
  margin?: Partial<Margin>;
  showDots?: boolean;
  className?: string;
  loading?: boolean;
};

const DEFAULT_MARGIN: Margin = { top: 14, right: 16, bottom: 26, left: 46 };

export function LineChart({
  series,
  labels,
  height = 280,
  title,
  subtitle,
  eyebrow,
  actions,
  valueFormat = axisNumber,
  tooltipFormat,
  curve = 'smooth',
  showGrid = true,
  showLegend = true,
  yTicks = 5,
  margin: marginOverride,
  showDots = false,
  className,
  loading
}: LineChartProps) {
  const { ref, width } = useChartSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const margin = { ...DEFAULT_MARGIN, ...marginOverride };
  const inner = innerSize(width, height, margin);
  const fmtTooltip = tooltipFormat ?? valueFormat;

  const ordered = useMemo(
    () => [...series].sort((a, b) => (a.z ?? 0) - (b.z ?? 0)),
    [series]
  );

  const geometry = useMemo(() => {
    const allValues = ordered.flatMap((s) => s.values);
    const rawMax = allValues.length ? Math.max(...allValues) : 0;
    const rawMin = allValues.length ? Math.min(...allValues) : 0;
    const bounds = niceBounds(Math.min(0, rawMin), rawMax, yTicks);
    const y = linearScale([bounds.min, bounds.max], [inner.bottom, inner.top]);
    const count = Math.max(...ordered.map((s) => s.values.length), 1);
    const positions = sampleX(count, inner.left, inner.right);

    const lines = ordered.map((s) => {
      const points = s.values.map((v, i) => ({
        x: positions[i] ?? inner.left,
        y: y.map(v)
      }));
      return {
        series: s,
        points,
        line: curve === 'smooth' ? smoothPath(points) : linePath(points),
        area: s.area ? areaPath(points, inner.bottom) : null
      };
    });

    return {
      y,
      ys: buildTicks(bounds.min, bounds.max, bounds.step),
      positions,
      lines,
      count
    };
  }, [
    ordered,
    inner.left,
    inner.right,
    inner.top,
    inner.bottom,
    yTicks,
    curve
  ]);

  const legend: LegendItem[] | undefined = showLegend
    ? ordered.map((s) => ({
        label: s.label,
        color: s.color,
        value: fmtTooltip(s.values[s.values.length - 1] ?? 0)
      }))
    : undefined;

  const hoverX = hover !== null ? geometry.positions[hover] : null;
  const tooltipRows: TooltipRow[] =
    hover !== null
      ? ordered.map((s) => ({
          label: s.label,
          value: fmtTooltip(s.values[hover] ?? 0),
          color: s.color
        }))
      : [];

  // Show at most ~8 x labels to avoid crowding.
  const labelStep = Math.max(1, Math.ceil(labels.length / 8));

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      actions={actions}
      legend={legend}
      loading={loading}
      empty={!loading && ordered.every((s) => s.values.length === 0)}
      height={height}
      className={className}
    >
      <div ref={ref} className="relative w-full" style={{ height }}>
        <svg
          ref={svgRef}
          width={width}
          height={height}
          role="img"
          aria-label={title ?? 'Line chart'}
          className="overflow-visible"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * width;
            if (x < inner.left - 4 || x > inner.right + 4) {
              setHover(null);
              return;
            }
            setHover(nearestIndex(x, geometry.positions));
          }}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            {geometry.lines.map(({ series: s }) => (
              <linearGradient
                key={s.id}
                id={`lc-grad-${s.id}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>

          {/* gridlines */}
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
                strokeWidth={1}
              />
            ))}

          {/* y axis labels */}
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

          {/* x axis labels */}
          {labels.map((label, i) =>
            i % labelStep === 0 ? (
              <text
                key={`xlab-${label}-${i}`}
                x={geometry.positions[i] ?? 0}
                y={height - 6}
                textAnchor="middle"
                className="fill-ink/40"
                style={{ fontSize: 10 }}
              >
                {label}
              </text>
            ) : null
          )}

          {/* crosshair */}
          {hoverX !== null && (
            <line
              x1={hoverX}
              x2={hoverX}
              y1={inner.top}
              y2={inner.bottom}
              stroke="#1A1714"
              strokeOpacity={0.18}
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}

          {/* areas then lines */}
          {geometry.lines.map(({ series: s, area }) =>
            area ? (
              <path
                key={`area-${s.id}`}
                d={area}
                fill={`url(#lc-grad-${s.id})`}
              />
            ) : null
          )}
          {geometry.lines.map(({ series: s, line }) => (
            <path
              key={`line-${s.id}`}
              d={line}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={s.dashed ? '5 4' : undefined}
            />
          ))}

          {/* dots */}
          {showDots &&
            geometry.lines.map(({ series: s, points }) =>
              points.map((p, i) => (
                <circle
                  key={`dot-${s.id}-${i}`}
                  cx={p.x}
                  cy={p.y}
                  r={2.5}
                  fill="#F4F0E8"
                  stroke={s.color}
                  strokeWidth={1.5}
                />
              ))
            )}

          {/* hover markers */}
          {hover !== null &&
            geometry.lines.map(({ series: s, points }) => {
              const p = points[hover];
              if (!p) return null;
              return (
                <circle
                  key={`hover-${s.id}`}
                  cx={p.x}
                  cy={p.y}
                  r={4}
                  fill={s.color}
                  stroke="#F4F0E8"
                  strokeWidth={2}
                />
              );
            })}
        </svg>

        <ChartTooltip
          visible={hover !== null && tooltipRows.length > 0}
          x={hoverX ?? 0}
          y={margin.top}
          title={hover !== null ? (labels[hover] ?? '') : ''}
          rows={tooltipRows}
          containerWidth={width}
        />
      </div>
    </ChartFrame>
  );
}
