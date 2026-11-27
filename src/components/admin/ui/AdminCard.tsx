import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';

/**
 * Surface primitives for the back-office. `AdminCard` is the workhorse panel
 * that everything else (tables, charts, forms) sits inside.
 */
export function AdminCard({
  children,
  className,
  padded = true,
  as: Tag = 'section'
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
  as?: 'section' | 'div' | 'article' | 'aside';
}) {
  return (
    <Tag
      className={cn(
        'rounded-lg border border-ink/10 bg-paper/80 shadow-[0_1px_0_rgba(26,23,20,0.02)]',
        padded && 'p-5',
        className
      )}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  className
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'flex items-start justify-between gap-3 mb-4',
        className
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="small-caps text-[10px] tracking-[0.24em] text-ink/45 mb-1">
            {eyebrow}
          </p>
        )}
        <h2 className="font-serif text-xl tracking-tight text-ink truncate">
          {title}
        </h2>
        {subtitle && (
          <p className="text-[12.5px] text-ink/55 mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 shrink-0">{actions}</div>
      )}
    </header>
  );
}

/** A titled section divider inside a card. */
export function CardSection({
  title,
  description,
  children,
  className
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('border-t border-ink/8 pt-4 mt-4 first:border-0 first:pt-0 first:mt-0', className)}>
      <h3 className="text-[13px] font-medium text-ink">{title}</h3>
      {description && (
        <p className="text-[12px] text-ink/50 mt-0.5 mb-2">{description}</p>
      )}
      <div className={description ? '' : 'mt-2'}>{children}</div>
    </div>
  );
}

/** Grid of cards used by dashboards. */
export function CardGrid({
  children,
  columns = 4,
  className
}: {
  children: ReactNode;
  columns?: 2 | 3 | 4;
  className?: string;
}) {
  const cols = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
  }[columns];
  return (
    <div className={cn('grid gap-4', cols, className)}>{children}</div>
  );
}
