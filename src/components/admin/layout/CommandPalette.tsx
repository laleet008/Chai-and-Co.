'use client';

/**
 * Global command palette (⌘K / Ctrl+K).
 *
 * Searches orders, customers, products, inventory, discounts, reviews and
 * static pages through `searchDataset`, grouped by entity type, with full
 * keyboard navigation. Selecting a result routes to the entity.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { defaultEasing } from '@/lib/motion';
import {
  groupResults,
  highlightSegments,
  searchDataset,
  SEARCH_TYPE_LABELS,
  type SearchEntityType,
  type SearchResult
} from '@/lib/admin/search';
import { useAdminData } from '@/store/admin/data';

const GROUP_ORDER: SearchEntityType[] = [
  'order',
  'customer',
  'product',
  'inventory',
  'discount',
  'review',
  'page'
];

const TYPE_GLYPH: Record<SearchEntityType, string> = {
  order: '◵',
  customer: '☺',
  product: '◈',
  inventory: '▤',
  discount: '％',
  review: '★',
  page: '⌘'
};

function flatten(groups: Record<SearchEntityType, SearchResult[]>): SearchResult[] {
  const out: SearchResult[] = [];
  for (const type of GROUP_ORDER) out.push(...(groups[type] ?? []));
  return out;
}

export function CommandPalette({
  open,
  onClose
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const dataset = useAdminData((s) => s.dataset);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const grouped = useMemo(() => {
    if (!dataset || query.trim().length === 0) {
      return {
        order: [],
        customer: [],
        product: [],
        inventory: [],
        discount: [],
        review: [],
        page: []
      } as Record<SearchEntityType, SearchResult[]>;
    }
    return groupResults(searchDataset(dataset, query, { limitPerType: 4 }));
  }, [dataset, query]);

  const flat = useMemo(() => flatten(grouped), [grouped]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((i) => Math.min(flat.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const target = flat[active];
        if (target) {
          router.push(target.href);
          onClose();
        }
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, flat, active, router, onClose]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  let runningIndex = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: defaultEasing }}
        >
          <div
            className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.24, ease: defaultEasing }}
            className="relative z-10 w-full max-w-[640px] overflow-hidden rounded-xl border border-ink/15 bg-paper shadow-[0_40px_120px_-30px_rgba(26,23,20,0.6)]"
          >
            <div className="flex items-center gap-3 border-b border-ink/10 px-4">
              <span className="text-ink/40" aria-hidden>
                ⌕
              </span>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search orders, customers, products…"
                className="h-14 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink/35 focus:outline-none"
                aria-label="Search"
              />
              <kbd className="hidden rounded border border-ink/15 px-1.5 py-0.5 text-[10.5px] text-ink/45 sm:block">
                ESC
              </kbd>
            </div>

            <div
              ref={listRef}
              className="max-h-[52vh] overflow-y-auto px-2 py-2"
              role="listbox"
            >
              {query.trim().length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-[13px] text-ink/45">
                    Type to search across the whole console.
                  </p>
                  <p className="mt-2 text-[11.5px] text-ink/35">
                    Try{' '}
                    <span className="font-mono text-ink/55">status:shipped</span>,{' '}
                    <span className="font-mono text-ink/55">segment:vip</span> or{' '}
                    <span className="font-mono text-ink/55">type:green</span>
                  </p>
                </div>
              ) : flat.length === 0 ? (
                <p className="px-4 py-10 text-center text-[13px] text-ink/45">
                  No matches for “{query}”.
                </p>
              ) : (
                GROUP_ORDER.map((type) => {
                  const items = grouped[type] ?? [];
                  if (!items.length) return null;
                  return (
                    <div key={type} className="mb-1">
                      <p className="px-3 pb-1 pt-2 text-[10px] uppercase tracking-[0.16em] text-ink/40">
                        {SEARCH_TYPE_LABELS[type]}
                      </p>
                      {items.map((item) => {
                        runningIndex += 1;
                        const index = runningIndex;
                        const isActive = index === active;
                        return (
                          <button
                            key={`${item.type}-${item.id}`}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            data-index={index}
                            onMouseEnter={() => setActive(index)}
                            onClick={() => {
                              router.push(item.href);
                              onClose();
                            }}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors',
                              isActive ? 'bg-ink text-paper' : 'text-ink hover:bg-ink/5'
                            )}
                          >
                            <span
                              className={cn(
                                'grid h-7 w-7 shrink-0 place-items-center rounded-md text-[13px]',
                                isActive ? 'bg-paper/15 text-paper' : 'bg-cream text-ink/60'
                              )}
                              style={
                                item.accent && !isActive
                                  ? { color: item.accent }
                                  : undefined
                              }
                              aria-hidden
                            >
                              {TYPE_GLYPH[item.type]}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13.5px] font-medium">
                                <Highlight text={item.title} query={query} />
                              </span>
                              <span
                                className={cn(
                                  'block truncate text-[11.5px]',
                                  isActive ? 'text-paper/70' : 'text-ink/50'
                                )}
                              >
                                {item.subtitle}
                              </span>
                            </span>
                            {item.badge && (
                              <span
                                className={cn(
                                  'shrink-0 rounded-full px-2 py-0.5 text-[10.5px]',
                                  isActive
                                    ? 'bg-paper/15 text-paper/80'
                                    : 'bg-cream text-ink/55'
                                )}
                              >
                                {item.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-ink/10 px-4 py-2 text-[11px] text-ink/40">
              <span className="flex items-center gap-3">
                <span>↑↓ to navigate</span>
                <span>↵ to open</span>
              </span>
              <span>{flat.length} result{flat.length === 1 ? '' : 's'}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  const parts = highlightSegments(text, query.trim().split(/\s+/)[0] ?? '');
  return (
    <>
      {parts.map((part, i) =>
        part.match ? (
          <mark key={i} className="bg-gold/30 text-inherit">
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        )
      )}
    </>
  );
}
