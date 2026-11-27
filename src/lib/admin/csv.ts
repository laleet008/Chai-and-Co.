/**
 * CSV serialisation + download helpers used by every "Export" action.
 *
 * The serializer is RFC-4180-aware: it quotes fields containing commas,
 * quotes or newlines and escapes embedded quotes by doubling them.
 */

export type CsvValue = string | number | boolean | null | undefined;

export type CsvColumn<T> = {
  header: string;
  /** Extract the raw value; formatting happens via `format`. */
  value: (row: T) => CsvValue;
  format?: (value: CsvValue, row: T) => CsvValue;
};

export function escapeCsvField(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function toCsv<T>(rows: T[], columns: CsvColumn<T>[], includeHeader = true): string {
  const lines: string[] = [];
  if (includeHeader) {
    lines.push(columns.map((c) => escapeCsvField(c.header)).join(','));
  }
  for (const row of rows) {
    const cells = columns.map((c) => {
      const raw = c.value(row);
      const out = c.format ? c.format(raw, row) : raw;
      return escapeCsvField(out);
    });
    lines.push(cells.join(','));
  }
  return lines.join('\r\n');
}

export function toTsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const header = columns.map((c) => c.header).join('\t');
  const body = rows
    .map((row) => columns.map((c) => String(c.value(row) ?? '')).join('\t'))
    .join('\n');
  return `${header}\n${body}`;
}

/** Parse a CSV string back into rows of string cells (handles quoted fields). */
export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.length > 1 || (r.length === 1 && r[0] !== ''));
}

export function buildFilename(prefix: string, extension = 'csv'): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  return `chai-and-co-${prefix}-${stamp}.${extension}`;
}

/** Trigger a browser download for generated content. No-ops on the server. */
export function downloadFile(content: string, filename: string, mime = 'text/csv;charset=utf-8'): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([`\uFEFF${content}`], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCsv<T>(rows: T[], columns: CsvColumn<T>[], prefix: string): string {
  const csv = toCsv(rows, columns);
  downloadFile(csv, buildFilename(prefix, 'csv'));
  return csv;
}

export function exportJson<T>(rows: T[], prefix: string): void {
  downloadFile(JSON.stringify(rows, null, 2), buildFilename(prefix, 'json'), 'application/json');
}

export function exportTsv<T>(rows: T[], columns: CsvColumn<T>[], prefix: string): void {
  downloadFile(toTsv(rows, columns), buildFilename(prefix, 'tsv'), 'text/tab-separated-values');
}

/** Number of bytes a dataset would produce — surfaced in the export dialog. */
export function estimateSize<T>(rows: T[], columns: CsvColumn<T>[]): number {
  return new Blob([toCsv(rows, columns)]).size;
}
