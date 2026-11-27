'use client';

import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';
import type { SortState } from '@/lib/admin/filters';
import { EmptyState } from './EmptyState';
import { SkeletonTable } from './Skeleton';

export type ColumnAlign = 'left' | 'right' | 'center';

export type Column<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  /** Provide to make the column sortable. */
  sortAccessor?: (row: T) => unknown;
  align?: ColumnAlign;
  width?: string;
  minWidth?: string;
  className?: string;
  headerClassName?: string;
  /** Hide the column below a breakpoint (responsive density). */
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl';
  /** Keep the column pinned while the table scrolls horizontally. */
  sticky?: boolean;
};

export type DataTableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  sort?: SortState<string> | null;
  onSortChange?: (sort: SortState<string>) => void;
  defaultSortDirection?: 'asc' | 'desc';
  onRowClick?: (row: T) => void;
  loading?: boolean;
  density?: 'comfortable' | 'compact';
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectedChange?: (ids: Set<string>) => void;
  footer?: ReactNode;
  className?: string;
  caption?: string;
  rowClassName?: (row: T) => string | undefined;
};

const ALIGN: Record<ColumnAlign, string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center'
};

const HIDE: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell'
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  sort,
  onSortChange,
  defaultSortDirection = 'desc',
  onRowClick,
  loading,
  density = 'comfortable',
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyAction,
  selectable,
  selectedIds,
  onSelectedChange,
  footer,
  className,
  caption,
  rowClassName
}: DataTableProps<T>) {
  const compact = density === 'compact';
  const cellPad = compact ? 'px-3 py-2' : 'px-4 py-3.5';

  if (loading) {
    return (
      <div
        className={cn(
          'rounded-lg border border-ink/10 bg-paper/80 overflow-hidden',
          className
        )}
      >
        <SkeletonTable rows={8} columns={Math.min(columns.length, 6)} />
      </div>
    );
  }

  const allSelected =
    selectable && rows.length > 0 && selectedIds
      ? rows.every((r) => selectedIds.has(rowKey(r)))
      : false;

  function toggleAll() {
    if (!onSelectedChange || !selectedIds) return;
    if (allSelected) {
      const next = new Set(selectedIds);
      rows.forEach((r) => next.delete(rowKey(r)));
      onSelectedChange(next);
    } else {
      const next = new Set(selectedIds);
      rows.forEach((r) => next.add(rowKey(r)));
      onSelectedChange(next);
    }
  }

  function toggleOne(id: string) {
    if (!onSelectedChange || !selectedIds) return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectedChange(next);
  }

  return (
    <div
      className={cn(
        'rounded-lg border border-ink/10 bg-paper/80 overflow-hidden',
        className
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13px]">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-ink/10 bg-cream/40">
              {selectable && (
                <th className={cn('w-10', cellPad)}>
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 accent-[#B3541E]"
                  />
                </th>
              )}
              {columns.map((col) => {
                const sortable = Boolean(col.sortAccessor && onSortChange);
                const active = sort?.key === col.id;
                return (
                  <th
                    key={col.id}
                    scope="col"
                    style={{ width: col.width, minWidth: col.minWidth }}
                    className={cn(
                      'whitespace-nowrap text-[10.5px] font-medium uppercase tracking-[0.09em] text-ink/50',
                      cellPad,
                      ALIGN[col.align ?? 'left'],
                      col.hideBelow && HIDE[col.hideBelow],
                      col.sticky &&
                        'sticky left-0 z-10 bg-cream/40 backdrop-blur',
                      col.headerClassName
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSortChange!(
                            active && sort
                              ? {
                                  key: col.id,
                                  direction:
                                    sort.direction === 'asc' ? 'desc' : 'asc'
                                }
                              : { key: col.id, direction: defaultSortDirection }
                          )
                        }
                        className={cn(
                          'inline-flex items-center gap-1 transition-colors hover:text-ink',
                          col.align === 'right' && 'flex-row-reverse',
                          active && 'text-ink'
                        )}
                      >
                        {col.header}
                        <SortGlyph state={active ? sort!.direction : null} />
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0)}>
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                    action={emptyAction}
                    className="border-0 bg-transparent py-12"
                  />
                </td>
              </tr>
            ) : (
              rows.map((row, index) => {
                const id = rowKey(row);
                const isSelected = selectedIds?.has(id) ?? false;
                return (
                  <tr
                    key={id}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'border-b border-ink/6 last:border-0 transition-colors',
                      onRowClick && 'cursor-pointer hover:bg-ink/[0.025]',
                      isSelected && 'bg-clay/[0.05]',
                      rowClassName?.(row)
                    )}
                  >
                    {selectable && (
                      <td
                        className={cellPad}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          aria-label="Select row"
                          checked={isSelected}
                          onChange={() => toggleOne(id)}
                          className="h-4 w-4 accent-[#B3541E]"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.id}
                        className={cn(
                          cellPad,
                          ALIGN[col.align ?? 'left'],
                          col.hideBelow && HIDE[col.hideBelow],
                          col.sticky && 'sticky left-0 z-10 bg-paper',
                          col.className
                        )}
                      >
                        {col.cell(row, index)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
          {footer && (
            <tfoot>
              <tr className="border-t border-ink/10 bg-cream/40 font-medium text-ink">
                {footer}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

function SortGlyph({ state }: { state: 'asc' | 'desc' | null }) {
  return (
    <svg
      width="9"
      height="12"
      viewBox="0 0 9 12"
      className="shrink-0"
      aria-hidden
    >
      <path
        d="M2 4.5L4.5 2L7 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={state === 'asc' ? 1 : 0.28}
      />
      <path
        d="M2 7.5L4.5 10L7 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={state === 'desc' ? 1 : 0.28}
      />
    </svg>
  );
}
