/**
 * Formatting helpers for the merchant back-office.
 *
 * Wraps the storefront's NPR formatter and adds merchant-specific formats:
 * compact numbers, compact currency, percentages, deltas, weights and SKUs.
 */

import { formatPrice } from '@/lib/format';

export { formatPrice };

export function formatNumber(value: number, fractionDigits = 0): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('en-NP', {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('en-NP', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

/** "NPR 1.2L" style compact currency for chart axes and KPI corners. */
export function formatCompactPrice(value: number): string {
  if (!Number.isFinite(value)) return 'NPR 0';
  const abs = Math.abs(value);
  if (abs >= 10_000_000) return `NPR ${(value / 10_000_000).toFixed(1)}Cr`;
  if (abs >= 100_000) return `NPR ${(value / 100_000).toFixed(1)}L`;
  if (abs >= 1_000) return `NPR ${(value / 1_000).toFixed(1)}k`;
  return `NPR ${Math.round(value)}`;
}

export function formatPercent(value: number, fractionDigits = 1): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(fractionDigits)}%`;
}

/** Signed delta, e.g. "+12.4%" / "−3.1%". */
export function formatDelta(value: number, fractionDigits = 1): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(fractionDigits)}%`;
}

export function formatGrams(grams: number): string {
  if (grams >= 1000) return `${(grams / 1000).toFixed(grams % 1000 === 0 ? 0 : 1)} kg`;
  return `${formatNumber(grams)} g`;
}

export function formatWeightLine(grams: number): string {
  return `${formatGrams(grams)}`;
}

export function formatSignedNumber(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(value))}`;
}

/** Turn a product name + gram weight into a stable merchant SKU. */
export function buildSku(productName: string, grams: number): string {
  const initials = productName
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase())
    .join('')
    .slice(0, 4)
    .padEnd(4, 'X');
  return `CC-${initials}-${grams}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function titleCase(input: string): string {
  return input
    .split(/[\s-_]+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

export function truncate(input: string, max = 80): string {
  if (input.length <= max) return input;
  return `${input.slice(0, max - 1).trimEnd()}…`;
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural ?? `${singular}s`}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Percentage change between two numbers; safe when the base is zero. */
export function percentChange(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function formatDurationMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!domain) return email;
  const visible = user!.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(1, user!.length - 2))}@${domain}`;
}

export function formatPhone(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (digits.startsWith('+977') && digits.length >= 13) {
    const local = digits.slice(4);
    return `+977 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
  }
  return phone;
}
