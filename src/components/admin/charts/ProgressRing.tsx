'use client';

import { useId } from 'react';
import { cn } from '@/lib/cn';
import { polar, withAlpha } from './chart-utils';

/**
 * Circular progress / target gauge. Used for monthly targets, storage
 * utilisation and completion meters.
 */
export function ProgressRing({
  value,
  max = 100,
  size = 120,
  thickness = 10,
  color = '#4F6F52',
  trackColor = 'rgba(26,23,20,0.08)',
  label,
  valueLabel,
  className
}: {
  value: number;
  max?: number;
  size?: number;
  thickness?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  valueLabel?: string;
  className?: string;
}) {
  const gradientId = useId();
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const radius = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * ratio;
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + ratio * Math.PI * 2;
  const knob = polar(cx, cy, radius, endAngle);

  const display = valueLabel ?? `${Math.round(ratio * 100)}%`;

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label ?? 'Progress'}: ${display}`}
    >
      <svg width={size} height={size} className="-rotate-0">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={withAlpha(color, 0.6)} />
          </linearGradient>
        </defs>
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={thickness}
        />
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          strokeDashoffset={0}
          transform={`rotate(-90 ${cx} ${cy})`}
          className="transition-[stroke-dasharray] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
        />
        {ratio > 0 && ratio < 1 && (
          <circle cx={knob.x} cy={knob.y} r={thickness / 2 - 1} fill="#F4F0E8" stroke={color} strokeWidth={2} />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-serif text-xl leading-none text-ink tabular-nums">
          {display}
        </span>
        {label && (
          <span className="mt-1 max-w-[80%] text-[10px] uppercase tracking-[0.12em] text-ink/45 truncate">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}

/** Linear progress meter with an optional target marker. */
export function ProgressBar({
  value,
  max = 100,
  color = '#B3541E',
  target,
  height = 8,
  className,
  showValue
}: {
  value: number;
  max?: number;
  color?: string;
  target?: number;
  height?: number;
  className?: string;
  showValue?: boolean;
}) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const targetRatio =
    target !== undefined && max > 0 ? Math.max(0, Math.min(1, target / max)) : null;
  return (
    <div className={cn('w-full', className)}>
      <div
        className="relative w-full overflow-hidden rounded-full bg-ink/8"
        style={{ height }}
        role="progressbar"
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          className="h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            width: `${ratio * 100}%`,
            background: `linear-gradient(90deg, ${withAlpha(color, 0.95)}, ${withAlpha(color, 0.65)})`
          }}
        />
        {targetRatio !== null && (
          <span
            className="absolute top-1/2 -translate-y-1/2 h-[140%] w-[2px] bg-ink/50"
            style={{ left: `${targetRatio * 100}%` }}
            aria-hidden
          />
        )}
      </div>
      {showValue && (
        <div className="mt-1 flex justify-between text-[11px] tabular-nums text-ink/55">
          <span>{Math.round(value).toLocaleString('en-NP')}</span>
          <span>{Math.round(max).toLocaleString('en-NP')}</span>
        </div>
      )}
    </div>
  );
}
