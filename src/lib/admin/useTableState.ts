'use client';

/**
 * Shared list-page state machine.
 *
 * Products, Orders, Customers, Inventory, Discounts and Reviews all present the
 * same interaction: a debounced search box, a sortable column, declarative
 * filters, pagination and optionally row selection. This hook owns that state so
 * each page only has to declare its filters and feed rows in.
 */

import { useCallback, useMemo, useState } from 'react';
import {
  DEFAULT_PAGE_SIZE,
  paginate,
  toggleSort,
  type Page,
  type SortState
} from './filters';
import { useDebouncedValue } from './hooks';

export type TableState<TSortKey extends string, TFilters> = {
  search: string;
  setSearch: (value: string) => void;
  /** Search value after debouncing, suitable for filtering. */
  query: string;
  sort: SortState<TSortKey> | null;
  setSort: (sort: SortState<TSortKey> | null) => void;
  onSortChange: (sort: SortState<TSortKey>) => void;
  filters: TFilters;
  setFilters: (patch: Partial<TFilters>) => void;
  resetFilters: () => void;
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (size: number) => void;
  selected: Set<string>;
  setSelected: (ids: Set<string>) => void;
  clearSelection: () => void;
  /** Slice `rows` for the current page and attach paging metadata. */
  pageOf: <T>(rows: T[]) => Page<T>;
  /** True when any search/filter deviates from the defaults. */
  isFiltered: boolean;
  reset: () => void;
};

export type UseTableStateOptions<TSortKey extends string, TFilters> = {
  initialSort?: SortState<TSortKey> | null;
  initialFilters: TFilters;
  initialPageSize?: number;
};

export function useTableState<TSortKey extends string, TFilters extends object>({
  initialSort = null,
  initialFilters,
  initialPageSize = DEFAULT_PAGE_SIZE
}: UseTableStateOptions<TSortKey, TFilters>): TableState<TSortKey, TFilters> {
  const [search, setSearchRaw] = useState('');
  const [sort, setSort] = useState<SortState<TSortKey> | null>(initialSort);
  const [filters, setFiltersRaw] = useState<TFilters>(initialFilters);
  const [page, setPageRaw] = useState(1);
  const [pageSize, setPageSizeRaw] = useState(initialPageSize);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const query = useDebouncedValue(search, 220);

  const setSearch = useCallback((value: string) => {
    setSearchRaw(value);
    setPageRaw(1);
  }, []);

  const setFilters = useCallback((patch: Partial<TFilters>) => {
    setFiltersRaw((prev) => ({ ...prev, ...patch }));
    setPageRaw(1);
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersRaw(initialFilters);
    setPageRaw(1);
  }, [initialFilters]);

  const onSortChange = useCallback(
    (next: SortState<TSortKey>) => {
      setSort((prev) => toggleSort(prev, next.key, next.direction));
      setPageRaw(1);
    },
    []
  );

  const setPage = useCallback((next: number) => setPageRaw(Math.max(1, next)), []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeRaw(size);
    setPageRaw(1);
  }, []);

  const clearSelection = useCallback(() => setSelected(new Set()), []);

  const isFiltered = useMemo(() => {
    if (search.trim().length > 0) return true;
    return JSON.stringify(filters) !== JSON.stringify(initialFilters);
  }, [search, filters, initialFilters]);

  const reset = useCallback(() => {
    setSearchRaw('');
    setSort(initialSort);
    setFiltersRaw(initialFilters);
    setPageRaw(1);
    setSelected(new Set());
  }, [initialSort, initialFilters]);

  const pageOf = useCallback(
    <T,>(rows: T[]): Page<T> => paginate(rows, page, pageSize),
    [page, pageSize]
  );

  return {
    search,
    setSearch,
    query,
    sort,
    setSort,
    onSortChange,
    filters,
    setFilters,
    resetFilters,
    page,
    setPage,
    pageSize,
    setPageSize,
    selected,
    setSelected,
    clearSelection,
    pageOf,
    isFiltered,
    reset
  };
}
