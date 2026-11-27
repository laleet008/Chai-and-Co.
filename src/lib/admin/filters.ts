/**
 * Generic list filtering, sorting and pagination used by every admin table.
 *
 * The design mirrors a typical server-side grid: a declarative filter state,
 * a comparator registry keyed by column id, and a pagination helper that
 * returns the visible window plus paging metadata.
 */

export type SortDirection = 'asc' | 'desc';

export type SortState<TKey extends string = string> = {
  key: TKey;
  direction: SortDirection;
};

export type PaginationState = {
  page: number; // 1-based
  pageSize: number;
};

export type Page<T> = {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  from: number; // 1-based index of first row
  to: number; // 1-based index of last row
  hasPrev: boolean;
  hasNext: boolean;
};

export const DEFAULT_PAGE_SIZE = 25;

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

export function paginate<T>(
  rows: T[],
  page: number,
  pageSize: number
): Page<T> {
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const start = (safePage - 1) * pageSize;
  const slice = rows.slice(start, start + pageSize);
  return {
    rows: slice,
    total,
    page: safePage,
    pageSize,
    pageCount,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(total, start + slice.length),
    hasPrev: safePage > 1,
    hasNext: safePage < pageCount
  };
}

export function pageNumbers(p: Page<unknown>, window = 5): (number | '…')[] {
  const { pageCount, page } = p;
  if (pageCount <= window + 2) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  const out: (number | '…')[] = [];
  const half = Math.floor(window / 2);
  let start = Math.max(2, page - half);
  let end = Math.min(pageCount - 1, page + half);
  if (page - half <= 2) end = Math.min(pageCount - 1, window);
  if (page + half >= pageCount - 1) start = Math.max(2, pageCount - window);
  out.push(1);
  if (start > 2) out.push('…');
  for (let i = start; i <= end; i++) out.push(i);
  if (end < pageCount - 1) out.push('…');
  out.push(pageCount);
  return out;
}

/* ------------------------------------------------------------------ */
/* Comparator helpers                                                  */
/* ------------------------------------------------------------------ */

export type Comparator<T> = (a: T, b: T) => number;

export function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean')
    return a === b ? 0 : a ? -1 : 1;
  return String(a).localeCompare(String(b), 'en', {
    numeric: true,
    sensitivity: 'base'
  });
}

export function makeComparator<T, TKey extends string>(
  accessors: Record<TKey, (row: T) => unknown>,
  sort: SortState<TKey>
): Comparator<T> {
  const accessor = accessors[sort.key];
  if (!accessor) return () => 0;
  const dir = sort.direction === 'asc' ? 1 : -1;
  return (a, b) => compareValues(accessor(a), accessor(b)) * dir;
}

export function sortRows<T, TKey extends string>(
  rows: T[],
  accessors: Record<TKey, (row: T) => unknown>,
  sort: SortState<TKey> | null
): T[] {
  if (!sort) return rows;
  return [...rows].sort(makeComparator(accessors, sort));
}

export function toggleSort<TKey extends string>(
  current: SortState<TKey> | null,
  key: TKey,
  defaultDirection: SortDirection = 'desc'
): SortState<TKey> {
  if (current?.key !== key) return { key, direction: defaultDirection };
  return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
}

/* ------------------------------------------------------------------ */
/* Text / set filters                                                  */
/* ------------------------------------------------------------------ */

export function matchesQuery(
  query: string,
  ...fields: (string | number | undefined | null)[]
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const terms = q.split(/\s+/).filter(Boolean);
  const haystack = fields
    .filter((f) => f !== null && f !== undefined)
    .join(' ')
    .toLowerCase();
  return terms.every((t) => haystack.includes(t));
}

export function inSet<T>(value: T, set: Set<T>): boolean {
  return set.size === 0 || set.has(value);
}

export function between(
  value: number,
  min: number | null,
  max: number | null
): boolean {
  if (min !== null && value < min) return false;
  if (max !== null && value > max) return false;
  return true;
}

/** Parse a free-text numeric range like "100-500" or ">=1000". */
export function parseNumericRange(input: string): {
  min: number | null;
  max: number | null;
} {
  const trimmed = input.trim();
  if (!trimmed) return { min: null, max: null };
  const gte = trimmed.match(/^>=\s*(\d+(?:\.\d+)?)$/);
  if (gte) return { min: Number(gte[1]), max: null };
  const lte = trimmed.match(/^<=\s*(\d+(?:\.\d+)?)$/);
  if (lte) return { min: null, max: Number(lte[1]) };
  const range = trimmed.match(/^(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)$/);
  if (range) return { min: Number(range[1]), max: Number(range[2]) };
  const single = Number(trimmed);
  if (!Number.isNaN(single)) return { min: single, max: single };
  return { min: null, max: null };
}

/* ------------------------------------------------------------------ */
/* Saved views                                                         */
/* ------------------------------------------------------------------ */

export type SavedView<TFilters> = {
  id: string;
  name: string;
  filters: TFilters;
  createdAt: number;
};

export function createSavedView<TFilters>(
  name: string,
  filters: TFilters
): SavedView<TFilters> {
  return {
    id: `view-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    filters,
    createdAt: Date.now()
  };
}

/* ------------------------------------------------------------------ */
/* Facet helpers (for building filter UIs)                             */
/* ------------------------------------------------------------------ */

export type FacetOption = { value: string; label: string; count: number };

export function buildFacet(
  rows: { value: string; label?: string }[]
): FacetOption[] {
  const map = new Map<string, FacetOption>();
  for (const r of rows) {
    const cur = map.get(r.value) ?? {
      value: r.value,
      label: r.label ?? r.value,
      count: 0
    };
    cur.count += 1;
    map.set(r.value, cur);
  }
  return [...map.values()].sort(
    (a, b) => b.count - a.count || a.value.localeCompare(b.value)
  );
}

/** Intersection count preview — how many rows a facet value would leave. */
export function facetCounts<T>(
  rows: T[],
  keyOf: (row: T) => string
): Map<string, number> {
  const map = new Map<string, number>();
  for (const row of rows) {
    const k = keyOf(row);
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return map;
}

/* ------------------------------------------------------------------ */
/* Multi-select helper                                                 */
/* ------------------------------------------------------------------ */

export function toggleInSet<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

export function setSize<T>(set: Set<T>): number {
  return set.size;
}

export function clearSet<T>(): Set<T> {
  return new Set<T>();
}

/* ------------------------------------------------------------------ */
/* Stats helpers for table footers                                     */
/* ------------------------------------------------------------------ */

export function sum<T>(rows: T[], pick: (row: T) => number): number {
  return rows.reduce((s, r) => s + pick(r), 0);
}

export function average<T>(rows: T[], pick: (row: T) => number): number {
  if (!rows.length) return 0;
  return sum(rows, pick) / rows.length;
}

export function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1]! + sorted[mid]!) / 2
    : sorted[mid]!;
}

export function min<T>(rows: T[], pick: (row: T) => number): number {
  return rows.length ? Math.min(...rows.map(pick)) : 0;
}

export function max<T>(rows: T[], pick: (row: T) => number): number {
  return rows.length ? Math.max(...rows.map(pick)) : 0;
}
