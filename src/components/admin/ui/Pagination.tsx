'use client';

import { cn } from '@/lib/cn';
import {
  PAGE_SIZE_OPTIONS,
  pageNumbers,
  type Page
} from '@/lib/admin/filters';

/** Pagination footer driven by the shared `Page<T>` metadata. */
export function Pagination<T>({
  page,
  onPageChange,
  onPageSizeChange,
  className,
  showPageSize = true
}: {
  page: Page<T>;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  className?: string;
  showPageSize?: boolean;
}) {
  const numbers = pageNumbers(page);

  return (
    <div
      className={cn(
        'flex flex-col-reverse gap-3 border-t border-ink/8 px-4 py-3 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <p className="text-[12px] text-ink/55 tabular-nums">
        {page.total === 0 ? (
          'No results'
        ) : (
          <>
            Showing <span className="text-ink/80">{page.from}–{page.to}</span> of{' '}
            <span className="text-ink/80">{page.total.toLocaleString('en-NP')}</span>
          </>
        )}
      </p>

      <div className="flex items-center gap-4">
        {showPageSize && onPageSizeChange && (
          <label className="flex items-center gap-2 text-[12px] text-ink/55">
            <span className="hidden sm:inline">Rows</span>
            <select
              value={page.pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded-md border border-ink/15 bg-paper px-2 py-1 text-[12px] text-ink focus:border-ink/40 focus:outline-none"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}

        <nav className="flex items-center gap-1" aria-label="Pagination">
          <PagerButton
            disabled={!page.hasPrev}
            onClick={() => onPageChange(page.page - 1)}
            aria-label="Previous page"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              <path d="M8.5 3L4.5 7l4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </PagerButton>

          {numbers.map((n, i) =>
            n === '…' ? (
              <span key={`gap-${i}`} className="px-1 text-[12px] text-ink/35">
                …
              </span>
            ) : (
              <PagerButton
                key={n}
                active={n === page.page}
                onClick={() => onPageChange(n)}
                aria-label={`Page ${n}`}
                aria-current={n === page.page ? 'page' : undefined}
              >
                {n}
              </PagerButton>
            )
          )}

          <PagerButton
            disabled={!page.hasNext}
            onClick={() => onPageChange(page.page + 1)}
            aria-label="Next page"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              <path d="M5.5 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </PagerButton>
        </nav>
      </div>
    </div>
  );
}

function PagerButton({
  children,
  active,
  disabled,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={cn(
        'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-[12px] tabular-nums transition-colors',
        active
          ? 'bg-ink text-paper'
          : 'text-ink/65 hover:bg-ink/6 disabled:opacity-30 disabled:hover:bg-transparent'
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
