import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';
import type { StatusMeta } from '@/lib/admin/constants';

export type Tone = StatusMeta['tone'];

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-ink/6 text-ink/70 border-ink/10',
  info: 'bg-indigo-500/10 text-indigo-900 border-indigo-500/20',
  progress: 'bg-clay/12 text-clay border-clay/25',
  success: 'bg-jade/12 text-jade border-jade/25',
  warning: 'bg-gold/18 text-[#7a6208] border-gold/30',
  danger: 'bg-[#a6461f]/12 text-[#8a3413] border-[#a6461f]/25'
};

const DOT_CLASSES: Record<Tone, string> = {
  neutral: 'bg-ink/40',
  info: 'bg-indigo-500',
  progress: 'bg-clay',
  success: 'bg-jade',
  warning: 'bg-gold',
  danger: 'bg-[#a6461f]'
};

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  className
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5',
        'text-[10px] font-medium uppercase tracking-[0.08em] whitespace-nowrap',
        TONE_CLASSES[tone],
        className
      )}
    >
      {dot && (
        <span
          className={cn('inline-block w-1.5 h-1.5 rounded-full', DOT_CLASSES[tone])}
          aria-hidden
        />
      )}
      {children}
    </span>
  );
}

/** Badge driven by a `{ label, tone }` metadata entry. */
export function MetaBadge({
  meta,
  dot = true,
  className
}: {
  meta: StatusMeta;
  dot?: boolean;
  className?: string;
}) {
  return (
    <Badge tone={meta.tone} dot={dot} className={className}>
      {meta.label}
    </Badge>
  );
}

/** Monospace-ish pill used for IDs, SKUs and codes. */
export function CodeBadge({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded border border-ink/10 bg-cream/70 px-1.5 py-0.5',
        'font-mono text-[11px] tracking-tight text-ink/80',
        className
      )}
    >
      {children}
    </span>
  );
}

/** Small count pill (e.g. unread notifications). */
export function CountPill({ count, max = 99 }: { count: number; max?: number }) {
  if (count <= 0) return null;
  return (
    <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-clay px-1.5 text-[10px] font-semibold leading-[18px] text-paper">
      {count > max ? `${max}+` : count}
    </span>
  );
}
