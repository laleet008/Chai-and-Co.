'use client';

/**
 * Reusable hooks for the merchant back-office: data bootstrap, date range
 * state, debouncing, media queries and localStorage-backed state.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAdminData } from '@/store/admin/data';
import { useAdminAuth } from '@/store/admin/auth';
import { useAdminPreferences } from '@/store/admin/preferences';
import {
  resolvePreset,
  type DateRange,
  type RangePreset,
} from '@/lib/admin/date';
import type { AdminDataset } from '@/lib/admin/types';

/** Bootstraps every admin store exactly once on the client. */
export function useAdminBootstrap(): { dataset: AdminDataset | null; ready: boolean; error: string | null } {
  const dataset = useAdminData((s) => s.dataset);
  const initialized = useAdminData((s) => s.initialized);
  const error = useAdminData((s) => s.error);
  const ensureData = useAdminData((s) => s.ensureInitialized);
  const ensureAuth = useAdminAuth((s) => s.ensureInitialized);
  const ensurePrefs = useAdminPreferences((s) => s.ensureInitialized);

  useEffect(() => {
    ensureData();
    ensureAuth();
    ensurePrefs();
  }, [ensureData, ensureAuth, ensurePrefs]);

  return { dataset, ready: initialized && dataset !== null, error };
}

/** Debounce any fast-changing value (search boxes, range sliders). */
export function useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/** Manage a date range plus its preset, with URL-friendly defaults. */
export function useDateRange(initialPreset: RangePreset = '30d') {
  const [preset, setPreset] = useState<RangePreset>(initialPreset);
  const [range, setRange] = useState<DateRange>(() => resolvePreset(initialPreset));

  const applyPreset = useCallback((next: RangePreset) => {
    setPreset(next);
    setRange(resolvePreset(next));
  }, []);

  const setCustomRange = useCallback((next: DateRange) => {
    setPreset('custom');
    setRange(next);
  }, []);

  const shift = useCallback((days: number) => {
    setRange((prev) => {
      const from = new Date(`${prev.from}T00:00:00.000Z`);
      const to = new Date(`${prev.to}T00:00:00.000Z`);
      from.setUTCDate(from.getUTCDate() + days);
      to.setUTCDate(to.getUTCDate() + days);
      return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
    });
  }, []);

  return { preset, range, applyPreset, setCustomRange, shift };
}

/** Track a CSS media query. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [query]);
  return matches;
}

/** localStorage-backed state with SSR safety. */
export function useLocalStorageState<T>(
  key: string,
  initial: T
): [T, (value: T | ((prev: T) => T)) => void] {
  const [state, setState] = useState<T>(initial);
  const loaded = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) setState(JSON.parse(raw) as T);
    } catch {
      /* ignore */
    }
    loaded.current = true;
  }, [key]);

  const update = useCallback(
    (value: T | ((prev: T) => T)) => {
      setState((prev) => {
        const next = typeof value === 'function' ? (value as (p: T) => T)(prev) : value;
        try {
          if (typeof window !== 'undefined') window.localStorage.setItem(key, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    },
    [key]
  );

  return [state, update];
}

/** Count-up animation for KPI numbers, reduced-motion aware. */
export function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setValue(target);
      return;
    }
    const from = fromRef.current;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(from + (target - from) * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      fromRef.current = target;
    };
  }, [target, duration]);

  return value;
}

/** Prevent body scroll while a modal / drawer is open. */
export function useLockBodyScroll(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}

/** Register a keyboard shortcut. */
export function useHotkey(combo: string, handler: () => void, enabled = true): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const parts = combo.toLowerCase().split('+');
    const key = parts[parts.length - 1]!;
    const needMeta = parts.includes('meta') || parts.includes('cmd');
    const needShift = parts.includes('shift');
    const onKey = (e: KeyboardEvent) => {
      const metaOk = needMeta ? e.metaKey || e.ctrlKey : !(e.metaKey || e.ctrlKey);
      const shiftOk = needShift ? e.shiftKey : true;
      if (metaOk && shiftOk && e.key.toLowerCase() === key) {
        e.preventDefault();
        handlerRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [combo, enabled]);
}

/** Observe whether an element is visible (used for lazy charts). */
export function useOnScreen<T extends Element>(ref: React.RefObject<T>, rootMargin = '120px'): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin]);
  return visible;
}

/** Memoised dataset view that also reports readiness. */
export function useDataset(): { dataset: AdminDataset | null; ready: boolean } {
  const { dataset, ready } = useAdminBootstrap();
  return useMemo(() => ({ dataset, ready }), [dataset, ready]);
}
