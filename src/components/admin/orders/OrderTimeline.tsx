'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { ORDER_STATUS_META } from '@/lib/admin/constants';
import { formatDateTime, relativeTime } from '@/lib/admin/date';
import { defaultEasing } from '@/lib/motion';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { EmptyState } from '@/components/admin/ui';
import type { OrderEvent } from '@/lib/admin/types';

/**
 * Vertical history of an order's lifecycle events. Renders newest first, with a
 * status transition badge for each step that carried a `from`/`to` pair.
 */
export function OrderTimeline({ events }: { events: OrderEvent[] }) {
  const reduced = useReducedMotion();

  if (events.length === 0) {
    return (
      <EmptyState
        title="No history yet"
        description="Status changes, notes and tracking updates will appear here."
        className="py-8"
      />
    );
  }

  const ordered = [...events].sort((a, b) => (a.at < b.at ? 1 : -1));

  return (
    <ol className="relative space-y-4 pl-5">
      <span
        className="absolute left-[5px] top-1.5 bottom-1.5 w-px bg-ink/12"
        aria-hidden
      />
      {ordered.map((event, index) => {
        const to = event.to ? ORDER_STATUS_META[event.to] : null;
        const from = event.from ? ORDER_STATUS_META[event.from] : null;
        return (
          <motion.li
            key={event.id}
            initial={reduced ? false : { opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: defaultEasing, delay: reduced ? 0 : index * 0.03 }}
            className="relative"
          >
            <span
              className={cn(
                'absolute -left-5 top-1 grid h-2.5 w-2.5 place-items-center rounded-full ring-4 ring-paper',
                to ? 'bg-clay' : 'bg-ink/40'
              )}
              aria-hidden
            />
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="text-[13px] font-medium text-ink">{event.label}</p>
              <time
                className="text-[11px] text-ink/40 tabular-nums"
                dateTime={event.at}
                title={formatDateTime(event.at)}
              >
                {relativeTime(event.at)}
              </time>
            </div>
            <p className="mt-0.5 text-[11.5px] text-ink/50">
              {event.actor}
              {from && to ? (
                <span className="ml-1.5 inline-flex items-center gap-1">
                  <span className="text-ink/35">{from.label}</span>
                  <span aria-hidden>→</span>
                  <span className="text-ink/60">{to.label}</span>
                </span>
              ) : null}
            </p>
          </motion.li>
        );
      })}
    </ol>
  );
}
