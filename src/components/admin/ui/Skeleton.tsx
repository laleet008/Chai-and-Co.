import { cn } from '@/lib/cn';
import type { CSSProperties, ReactNode } from 'react';

/**
 * Shimmering placeholder used by tables, cards and charts while the dataset
 * boots. Purely presentational; respects the global reduced-motion rule via
 * Tailwind's `motion-reduce` variant.
 */
export function Skeleton({
  className,
  style,
  rounded = 'md'
}: {
  className?: string;
  style?: CSSProperties;
  rounded?: 'sm' | 'md' | 'lg' | 'full';
}) {
  const radius = {
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full'
  }[rounded];
  return (
    <span
      aria-hidden
      className={cn(
        'block bg-ink/8 animate-pulse motion-reduce:animate-none',
        radius,
        className
      )}
      style={style}
    />
  );
}

export function SkeletonText({
  lines = 3,
  className
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-3"
          style={{ width: i === lines - 1 ? '62%' : '100%' }}
        />
      ))}
    </div>
  );
}

export function SkeletonTable({
  rows = 6,
  columns = 5
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div className="w-full" role="status" aria-label="Loading table">
      <div className="flex gap-4 px-4 py-3 border-b border-ink/8">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 px-4 py-3.5 border-b border-ink/5">
          {Array.from({ length: columns }).map((_, c) => (
            <Skeleton
              key={c}
              className="h-3.5 flex-1"
              style={{ width: c === 0 ? '40%' : undefined }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonCard({ children }: { children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-ink/10 bg-paper/80 p-5 space-y-3">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-7 w-32" />
      {children ?? <Skeleton className="h-3 w-full" />}
    </div>
  );
}

/** Full-panel loading state with a label. */
export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <span
        className="w-6 h-6 rounded-full border-2 border-ink/20 border-t-ink animate-spin motion-reduce:animate-none"
        aria-hidden
      />
      <p className="text-[12px] text-ink/50">{label}</p>
    </div>
  );
}
