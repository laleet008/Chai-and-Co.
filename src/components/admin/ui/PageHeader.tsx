'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Standard page masthead for every console route: an optional eyebrow, a serif
 * title in the storefront's editorial voice, a supporting description and a
 * right-aligned action cluster. Keeps page headers consistent without
 * duplicating layout markup.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
  className
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between',
        className
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="small-caps text-[10px] tracking-[0.22em] text-ink/45">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 font-serif text-[26px] leading-tight tracking-tight text-ink sm:text-[30px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink/55">
            {description}
          </p>
        )}
        {meta && <div className="mt-2 flex flex-wrap items-center gap-2">{meta}</div>}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}

/** A quiet inline section heading used between stacked panels. */
export function SectionTitle({
  title,
  description,
  action,
  className
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 className="font-serif text-[18px] leading-tight text-ink">{title}</h2>
        {description && (
          <p className="mt-0.5 text-[12px] text-ink/50">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
