'use client';

import { useId, useMemo, useState } from 'react';
import { cn } from '@/lib/cn';
import { smoothPath, sampleX, withAlpha, nearestIndex } from './chart-utils';

/**
 * Tiny inline trend line used inside KPI tiles and table cells.
 * Renders a gradient fill plus a hover dot with an optional value read-out.
 */
export function Sparkline({
  values,
  color = '#B3541E',
  width = 120,
  height = 36,
  showArea = true,
  showLastDot = true,
  interactive = false,
  onHoverIndex,
  className
}: {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
  showArea?: boolean;
  showLastDot?: boolean;
  interactive?: boolean;
  onHoverIndex?: (index: number | null) => void;
  className?: string;
}) {
  const gradientId = useId();
  const [hover, setHover] = useState<number | null>(null);

  const { line, area, xs, min, max } = useMemo(() => {
    if (values.length === 0) {
      return { line: '', area: '', xs: [] as number[], min: 0, max: 0 };
    }
    const localMin = Math.min(...values);
    const localMax = Math.max(...values);
    const span = localMax - localMin || 1;
    const pad = 3;
    const positions = sampleX(values.length, pad, width - pad);
    const points = values.map((v, i) => ({
      x: positions[i]!,
      y: height - pad - ((v - localMin) / span) * (height - pad * 2)
    }));
    const path = smoothPath(points);
    return {
      line: path,
      area:
        points.length > 1
          ? `${path} L ${points[points.length - 1]!.x} ${height} L ${points[0]!.x} ${height} Z`
          : '',
      xs: positions,
      min: localMin,
      max: localMax
    };
  }, [values, width, height]);

  if (values.length === 0) {
    return (
      <svg width={width} height={height} className={className} aria-hidden>
        <line
          x1={0}
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke="currentColor"
          strokeOpacity={0.15}
          strokeDasharray="3 3"
        />
      </svg>
    );
  }

  const hoverY =
    hover !== null && hover < values.length
      ? height - 3 - ((values[hover]! - min) / (max - min || 1)) * (height - 6)
      : null;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn('overflow-visible', className)}
      role="img"
      aria-label={`Trend from ${Math.round(min)} to ${Math.round(max)}`}
      onMouseMove={
        interactive
          ? (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * width;
              const idx = nearestIndex(x, xs);
              setHover(idx);
              onHoverIndex?.(idx);
            }
          : undefined
      }
      onMouseLeave={
        interactive
          ? () => {
              setHover(null);
              onHoverIndex?.(null);
            }
          : undefined
      }
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      {showArea && area && <path d={area} fill={`url(#${gradientId})`} />}
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {showLastDot && (
        <circle
          cx={xs[xs.length - 1]}
          cy={
            height - 3 - ((values[values.length - 1]! - min) / (max - min || 1)) * (height - 6)
          }
          r={2.5}
          fill={color}
          stroke="#F4F0E8"
          strokeWidth={1}
        />
      )}
      {interactive && hover !== null && hoverY !== null && (
        <>
          <line
            x1={xs[hover]}
            y1={0}
            x2={xs[hover]}
            y2={height}
            stroke={withAlpha(color, 0.3)}
            strokeWidth={1}
            strokeDasharray="2 2"
          />
          <circle cx={xs[hover]} cy={hoverY} r={3} fill={color} stroke="#F4F0E8" strokeWidth={1.5} />
        </>
      )}
    </svg>
  );
}

/** Two-tone comparison sparkline (current vs previous period). */
export function SparklineCompare({
  current,
  previous,
  color = '#B3541E',
  comparisonColor = '#C7CBC4',
  width = 140,
  height = 40
}: {
  current: number[];
  previous: number[];
  color?: string;
  comparisonColor?: string;
  width?: number;
  height?: number;
}) {
  return (
    <div className="relative">
      <div className="absolute inset-0">
        <Sparkline
          values={previous}
          color={comparisonColor}
          width={width}
          height={height}
          showArea={false}
          showLastDot={false}
        />
      </div>
      <Sparkline values={current} color={color} width={width} height={height} />
    </div>
  );
}
