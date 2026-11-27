/**
 * Geometry + scale helpers for the code-generated SVG chart kit.
 *
 * Everything here is pure maths so it can be unit-tested independently of the
 * React components. The kit deliberately avoids any charting dependency so the
 * back-office honours the project's "zero external assets" policy.
 */

export type Point = { x: number; y: number };

export type Scale = {
  domain: [number, number];
  range: [number, number];
  map: (value: number) => number;
  invert: (value: number) => number;
};

/** Build a linear scale from a numeric domain to a pixel range. */
export function linearScale(
  domain: [number, number],
  range: [number, number]
): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return {
    domain,
    range,
    map: (value: number) => r0 + ((value - d0) / span) * (r1 - r0),
    invert: (value: number) => d0 + ((value - r0) / (r1 - r0 || 1)) * span
  };
}

/** Pick a "nice" upper bound and step for an axis (1/2/2.5/5 × 10ⁿ). */
export function niceBounds(
  min: number,
  max: number,
  ticks = 5
): { min: number; max: number; step: number } {
  if (min === max) {
    if (min === 0) return { min: 0, max: 1, step: 0.2 };
    return { min: Math.min(0, min), max: max * 1.2, step: max / ticks };
  }
  const range = max - min;
  const rawStep = range / ticks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const residual = rawStep / magnitude;
  let niceResidual: number;
  if (residual <= 1) niceResidual = 1;
  else if (residual <= 2) niceResidual = 2;
  else if (residual <= 2.5) niceResidual = 2.5;
  else if (residual <= 5) niceResidual = 5;
  else niceResidual = 10;
  const step = niceResidual * magnitude;
  const niceMin = Math.floor(min / step) * step;
  const niceMax = Math.ceil(max / step) * step;
  return { min: niceMin, max: niceMax === niceMin ? niceMin + step : niceMax, step };
}

/** Generate tick values between min and max inclusive. */
export function ticks(min: number, max: number, step: number): number[] {
  if (step <= 0) return [min, max];
  const out: number[] = [];
  const count = Math.min(200, Math.ceil((max - min) / step) + 1);
  for (let i = 0; i < count; i++) {
    const v = min + i * step;
    out.push(Math.round(v * 1e6) / 1e6);
  }
  return out;
}

/** Evenly-spaced sample positions for the x axis of an n-point series. */
export function sampleX(count: number, left: number, right: number): number[] {
  if (count <= 1) return [left];
  const span = right - left;
  return Array.from({ length: count }, (_, i) => left + (span * i) / (count - 1));
}

/** Straight polyline path from ordered points. */
export function linePath(points: Point[]): string {
  if (!points.length) return '';
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${round(p.x)} ${round(p.y)}`)
    .join(' ');
}

/**
 * Monotone cubic interpolation — the same smoothing idea as d3's curveMonotoneX
 * but small enough to live inline. Produces gentle, non-overshooting curves.
 */
export function smoothPath(points: Point[]): string {
  const n = points.length;
  if (n === 0) return '';
  if (n < 3) return linePath(points);

  const dx: number[] = [];
  const dy: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1]!.x - points[i]!.x;
    dy[i] = points[i + 1]!.y - points[i]!.y;
    m[i] = dy[i]! / (dx[i]! || 1);
  }

  const tangents: number[] = new Array(n);
  tangents[0] = m[0]!;
  tangents[n - 1] = m[n - 2]!;
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1]! * m[i]! <= 0) tangents[i] = 0;
    else tangents[i] = (m[i - 1]! + m[i]!) / 2;
  }

  let d = `M ${round(points[0]!.x)} ${round(points[0]!.y)}`;
  for (let i = 0; i < n - 1; i++) {
    const x0 = points[i]!.x;
    const y0 = points[i]!.y;
    const x1 = points[i + 1]!.x;
    const y1 = points[i + 1]!.y;
    const h = (x1 - x0) / 3;
    const c1x = x0 + h;
    const c1y = y0 + tangents[i]! * h;
    const c2x = x1 - h;
    const c2y = y1 - tangents[i + 1]! * h;
    d += ` C ${round(c1x)} ${round(c1y)}, ${round(c2x)} ${round(c2y)}, ${round(x1)} ${round(y1)}`;
  }
  return d;
}

/** Close a line path down to a baseline to form a filled area. */
export function areaPath(points: Point[], baseline: number): string {
  if (!points.length) return '';
  const top = smoothPath(points);
  const last = points[points.length - 1]!;
  const first = points[0]!;
  return `${top} L ${round(last.x)} ${round(baseline)} L ${round(first.x)} ${round(baseline)} Z`;
}

/** Rounded-top rectangle path for bar charts. */
export function barPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius = 3
): string {
  const r = Math.max(0, Math.min(radius, width / 2, height));
  const h = Math.max(0, height);
  return [
    `M ${round(x)} ${round(y + h)}`,
    `L ${round(x)} ${round(y + r)}`,
    `Q ${round(x)} ${round(y)} ${round(x + r)} ${round(y)}`,
    `L ${round(x + width - r)} ${round(y)}`,
    `Q ${round(x + width)} ${round(y)} ${round(x + width)} ${round(y + r)}`,
    `L ${round(x + width)} ${round(y + h)}`,
    'Z'
  ].join(' ');
}

/** Arc path for donut / pie segments. */
export function arcPath(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polar(cx, cy, radius, startAngle);
  const end = polar(cx, cy, radius, endAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  return `M ${round(start.x)} ${round(start.y)} A ${radius} ${radius} 0 ${largeArc} 1 ${round(end.x)} ${round(end.y)}`;
}

/** Donut segment (outer arc + inner arc reversed). */
export function donutSegment(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  startAngle: number,
  endAngle: number
): string {
  const o1 = polar(cx, cy, outer, startAngle);
  const o2 = polar(cx, cy, outer, endAngle);
  const i1 = polar(cx, cy, inner, endAngle);
  const i2 = polar(cx, cy, inner, startAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  return [
    `M ${round(o1.x)} ${round(o1.y)}`,
    `A ${outer} ${outer} 0 ${largeArc} 1 ${round(o2.x)} ${round(o2.y)}`,
    `L ${round(i1.x)} ${round(i1.y)}`,
    `A ${inner} ${inner} 0 ${largeArc} 0 ${round(i2.x)} ${round(i2.y)}`,
    'Z'
  ].join(' ');
}

export function polar(cx: number, cy: number, r: number, angle: number): Point {
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

/** Distribute a set of values into contiguous angles starting at -π/2 (top). */
export function angleSegments(
  values: number[],
  start = -Math.PI / 2
): { start: number; end: number; fraction: number }[] {
  const total = values.reduce((s, v) => s + v, 0);
  if (total <= 0) return values.map(() => ({ start, end: start, fraction: 0 }));
  let cursor = start;
  return values.map((v) => {
    const fraction = v / total;
    const end = cursor + fraction * Math.PI * 2;
    const seg = { start: cursor, end, fraction };
    cursor = end;
    return seg;
  });
}

/** Resolve a colour token (hex) at an opacity into an rgba string. */
export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Blend two hex colours (0 = a, 1 = b). */
export function mix(a: string, b: string, t: number): string {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const c = [0, 1, 2].map((i) =>
    Math.round(pa[i]! + (pb[i]! - pa[i]!) * t)
      .toString(16)
      .padStart(2, '0')
  );
  return `#${c.join('')}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16)
  ];
}

/** Choose a readable text colour for a filled swatch. */
export function contrastInk(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#1A1714' : '#F4F0E8';
}

export function round(value: number, dp = 2): number {
  const f = Math.pow(10, dp);
  return Math.round(value * f) / f;
}

/** Determine the index of the nearest sample to a given x position. */
export function nearestIndex(x: number, positions: number[]): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < positions.length; i++) {
    const d = Math.abs(positions[i]! - x);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  return best;
}

export type Margin = { top: number; right: number; bottom: number; left: number };

export const DEFAULT_MARGIN: Margin = { top: 16, right: 16, bottom: 28, left: 44 };

export function innerSize(
  width: number,
  height: number,
  margin: Margin
): { width: number; height: number; left: number; top: number; right: number; bottom: number } {
  return {
    width: Math.max(0, width - margin.left - margin.right),
    height: Math.max(0, height - margin.top - margin.bottom),
    left: margin.left,
    top: margin.top,
    right: width - margin.right,
    bottom: height - margin.bottom
  };
}

/** Compact axis label formatter (1.2k, 340, 4.5L …). */
export function axisNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 10_000_000) return `${round(value / 10_000_000, 1)}Cr`;
  if (abs >= 100_000) return `${round(value / 100_000, 1)}L`;
  if (abs >= 1_000) return `${round(value / 1_000, 1)}k`;
  if (abs >= 1) return `${Math.round(value)}`;
  if (abs === 0) return '0';
  return `${round(value, 1)}`;
}
