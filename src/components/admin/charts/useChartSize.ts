'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Measure a container so SVG charts can render at true pixel width (which keeps
 * stroke widths and dots undistorted, unlike viewBox stretching).
 */
export function useChartSize<T extends HTMLElement = HTMLDivElement>(
  fallbackWidth = 640
): {
  ref: React.RefObject<T>;
  width: number;
  height: number;
} {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: fallbackWidth, height: 0 });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0) {
      setSize((prev) =>
        Math.abs(prev.width - rect.width) < 0.5 && prev.height === rect.height
          ? prev
          : { width: rect.width, height: rect.height }
      );
    }
  }, []);

  useEffect(() => {
    measure();
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  return { ref, width: size.width, height: size.height };
}
