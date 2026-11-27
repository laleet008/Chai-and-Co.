import type { ISODate, ISODateTime } from './types';

export const MS_PER_DAY = 86_400_000;

/* ------------------------------------------------------------------ */
/* Basic conversion                                                    */
/* ------------------------------------------------------------------ */

export function toISO(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

export function toISODateTime(date: Date): ISODateTime {
  return date.toISOString();
}

export function parseISODate(iso: ISODate): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

export function parseISO(date: ISODate | ISODateTime): Date {
  return new Date(date);
}

export function startOfDay(d: Date): Date {
  const out = new Date(d);
  out.setUTCHours(0, 0, 0, 0);
  return out;
}

export function endOfDay(d: Date): Date {
  const out = new Date(d);
  out.setUTCHours(23, 59, 59, 999);
  return out;
}

export function startOfWeek(d: Date, weekStartsOn = 1): Date {
  const out = startOfDay(d);
  const day = out.getUTCDay();
  const diff = (day - weekStartsOn + 7) % 7;
  out.setUTCDate(out.getUTCDate() - diff);
  return out;
}

export function startOfMonth(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

export function endOfMonth(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 23, 59, 59, 999));
}

export function startOfYear(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
}

export function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setUTCDate(out.getUTCDate() + days);
  return out;
}

export function addMonths(d: Date, months: number): Date {
  const out = new Date(d);
  out.setUTCMonth(out.getUTCMonth() + months);
  return out;
}

export function diffInDays(a: Date, b: Date): number {
  return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / MS_PER_DAY);
}

export function diffInMonths(a: Date, b: Date): number {
  return (
    (a.getUTCFullYear() - b.getUTCFullYear()) * 12 +
    (a.getUTCMonth() - b.getUTCMonth())
  );
}

export function clampDate(d: Date, min: Date, max: Date): Date {
  if (d.getTime() < min.getTime()) return new Date(min);
  if (d.getTime() > max.getTime()) return new Date(max);
  return new Date(d);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

export function isWeekend(d: Date): boolean {
  const day = d.getUTCDay();
  return day === 0 || day === 6;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/* ------------------------------------------------------------------ */
/* Named ranges                                                        */
/* ------------------------------------------------------------------ */

export type RangePreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '14d'
  | '30d'
  | '90d'
  | 'mtd'
  | 'qtd'
  | 'ytd'
  | '12m'
  | 'all'
  | 'custom';

export type DateRange = { from: ISODate; to: ISODate };

export const RANGE_PRESET_LABELS: Record<RangePreset, string> = {
  today: 'Today',
  yesterday: 'Yesterday',
  '7d': 'Last 7 days',
  '14d': 'Last 14 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  mtd: 'Month to date',
  qtd: 'Quarter to date',
  ytd: 'Year to date',
  '12m': 'Last 12 months',
  all: 'All time',
  custom: 'Custom range',
};

export const RANGE_PRESETS: RangePreset[] = [
  'today',
  'yesterday',
  '7d',
  '14d',
  '30d',
  '90d',
  'mtd',
  'qtd',
  'ytd',
  '12m',
  'all',
];

export function resolvePreset(preset: RangePreset, now: Date = new Date()): DateRange {
  const end = endOfDay(now);
  switch (preset) {
    case 'today':
      return { from: toISO(startOfDay(now)), to: toISO(now) };
    case 'yesterday': {
      const y = addDays(now, -1);
      return { from: toISO(startOfDay(y)), to: toISO(y) };
    }
    case '7d':
      return { from: toISO(addDays(now, -6)), to: toISO(now) };
    case '14d':
      return { from: toISO(addDays(now, -13)), to: toISO(now) };
    case '30d':
      return { from: toISO(addDays(now, -29)), to: toISO(now) };
    case '90d':
      return { from: toISO(addDays(now, -89)), to: toISO(now) };
    case 'mtd':
      return { from: toISO(startOfMonth(now)), to: toISO(now) };
    case 'qtd': {
      const q = Math.floor(now.getUTCMonth() / 3);
      return { from: toISO(new Date(Date.UTC(now.getUTCFullYear(), q * 3, 1))), to: toISO(now) };
    }
    case 'ytd':
      return { from: toISO(startOfYear(now)), to: toISO(now) };
    case '12m':
      return { from: toISO(addMonths(now, -12)), to: toISO(now) };
    case 'all':
      return { from: '2024-01-01', to: toISO(end) };
    case 'custom':
    default:
      return { from: toISO(addDays(now, -29)), to: toISO(now) };
  }
}

/** Inclusive membership test for a datetime against a range. */
export function inRange(value: ISODate | ISODateTime, range: DateRange): boolean {
  const t = parseISO(value).getTime();
  const from = parseISODate(range.from).getTime();
  const to = endOfDay(parseISODate(range.to)).getTime();
  return t >= from && t <= to;
}

export function rangeLengthDays(range: DateRange): number {
  return diffInDays(parseISODate(range.to), parseISODate(range.from)) + 1;
}

/** Immediately-preceding window of the same length — used for deltas. */
export function previousRange(range: DateRange): DateRange {
  const len = rangeLengthDays(range);
  const from = parseISODate(range.from);
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(len - 1));
  return { from: toISO(prevFrom), to: toISO(prevTo) };
}

export type Granularity = 'day' | 'week' | 'month' | 'quarter';

export function pickGranularity(range: DateRange): Granularity {
  const len = rangeLengthDays(range);
  if (len <= 31) return 'day';
  if (len <= 120) return 'week';
  if (len <= 730) return 'month';
  return 'quarter';
}

export function eachDay(range: DateRange): ISODate[] {
  const out: ISODate[] = [];
  let cur = parseISODate(range.from);
  const end = parseISODate(range.to);
  while (cur.getTime() <= end.getTime()) {
    out.push(toISO(cur));
    cur = addDays(cur, 1);
  }
  return out;
}

export function eachMonth(range: DateRange): string[] {
  const out: string[] = [];
  let cur = startOfMonth(parseISODate(range.from));
  const end = parseISODate(range.to);
  while (cur.getTime() <= end.getTime()) {
    out.push(`${cur.getUTCFullYear()}-${String(cur.getUTCMonth() + 1).padStart(2, '0')}`);
    cur = addMonths(cur, 1);
  }
  return out;
}

/** ISO week key, e.g. "2026-W14". */
export function isoWeekKey(d: Date): string {
  const target = startOfDay(d);
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const diff = (target.getTime() - firstThursday.getTime()) / MS_PER_DAY;
  const week = 1 + Math.round((diff - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function bucketKey(value: ISODate | ISODateTime, g: Granularity): string {
  const d = parseISO(value);
  switch (g) {
    case 'day':
      return toISO(d);
    case 'week':
      return isoWeekKey(d);
    case 'month':
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    case 'quarter':
      return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`;
  }
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatDate(value: ISODate | ISODateTime): string {
  const d = parseISO(value);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatDateShort(value: ISODate | ISODateTime): string {
  const d = parseISO(value);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCFullYear()).slice(2)}`;
}

export function formatDateTime(value: ISODate | ISODateTime): string {
  const d = parseISO(value);
  return `${formatDate(value)} · ${formatTime(value)}`;
}

export function formatTime(value: ISODate | ISODateTime): string {
  const d = parseISO(value);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function formatMonthYear(value: ISODate | ISODateTime): string {
  const d = parseISO(value);
  return `${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatDayMonth(value: ISODate | ISODateTime): string {
  const d = parseISO(value);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function formatWeekday(value: ISODate | ISODateTime): string {
  return WEEKDAYS[parseISO(value).getUTCDay()]!;
}

export function bucketLabel(key: string, g: Granularity): string {
  if (g === 'month') {
    const [y, m] = key.split('-');
    return `${MONTHS[Number(m) - 1]} ${y!.slice(2)}`;
  }
  if (g === 'quarter') return key.replace('-', ' ');
  if (g === 'week') {
    const [y, w] = key.split('-W');
    return `W${w} ’${y!.slice(2)}`;
  }
  return formatDayMonth(key);
}

export function relativeTime(value: ISODate | ISODateTime, now: Date = new Date()): string {
  const diff = now.getTime() - parseISO(value).getTime();
  const sec = Math.round(diff / 1000);
  if (sec < 45) return 'just now';
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 30) return `${day}d ago`;
  const mo = Math.round(day / 30);
  if (mo < 12) return `${mo}mo ago`;
  const yr = Math.round(mo / 12);
  return `${yr}y ago`;
}

export function humanizeRange(range: DateRange): string {
  if (range.from === range.to) return formatDate(range.from);
  return `${formatDate(range.from)} – ${formatDate(range.to)}`;
}

export const MONTH_NAMES = MONTHS;
export const MONTH_NAMES_LONG = MONTHS_LONG;
export const WEEKDAY_NAMES = WEEKDAYS;

/** Build a calendar matrix (weeks × 7) for a given month, Monday-first. */
export function buildMonthMatrix(year: number, month: number): (ISODate | null)[][] {
  const first = new Date(Date.UTC(year, month, 1));
  const startOffset = (first.getUTCDay() + 6) % 7;
  const total = daysInMonth(year, month);
  const cells: (ISODate | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= total; d++) {
    cells.push(toISO(new Date(Date.UTC(year, month, d))));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (ISODate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
