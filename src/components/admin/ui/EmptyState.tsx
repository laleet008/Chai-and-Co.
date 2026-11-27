import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';

/**
 * Empty / error / no-results states. Every admin surface renders one of these
 * rather than a blank panel.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
  tone = 'neutral'
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  tone?: 'neutral' | 'error';
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-14 text-center',
        tone === 'error' ? 'border-[#a6461f]/30 bg-[#a6461f]/[0.03]' : 'border-ink/15 bg-ink/[0.015]',
        className
      )}
    >
      <span
        className={cn(
          'flex h-12 w-12 items-center justify-center rounded-full',
          tone === 'error' ? 'bg-[#a6461f]/10 text-[#8a3413]' : 'bg-ink/6 text-ink/40'
        )}
      >
        {icon ?? <DefaultGlyph />}
      </span>
      <div className="max-w-sm">
        <p className="font-serif text-lg text-ink">{title}</p>
        {description && (
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink/55">{description}</p>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

function DefaultGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
      <path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
    </svg>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <EmptyState
      tone="error"
      title={title}
      description={description}
      icon={
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
          <path d="M12 8v5M12 16.5h.01" strokeLinecap="round" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      }
      action={
        onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-md border border-ink/20 px-4 py-2 text-[12px] text-ink hover:bg-ink/5"
          >
            Try again
          </button>
        )
      }
    />
  );
}
