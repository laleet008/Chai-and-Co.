'use client';

import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { useToastStore, type Toast, type ToastTone } from '@/store/admin/toast';
import { defaultEasing } from '@/lib/motion';

const TONE_STYLES: Record<ToastTone, { bar: string; glyph: string }> = {
  info: { bar: 'bg-indigo-500', glyph: 'text-indigo-600' },
  success: { bar: 'bg-jade', glyph: 'text-jade' },
  warning: { bar: 'bg-gold', glyph: 'text-[#7a6208]' },
  danger: { bar: 'bg-[#a6461f]', glyph: 'text-[#8a3413]' }
};

const GLYPHS: Record<ToastTone, ReactNode> = {
  info: <path d="M12 8h.01M11 12h1v4h1" />,
  success: <path d="M5 12.5l4.5 4.5L19 7" />,
  warning: <path d="M12 8v5M12 16.5h.01M10.3 4l-8 14h19.4L13.7 4z" />,
  danger: <path d="M8 8l8 8M16 8l-8 8" />
};

/** Renders the toast queue in the bottom-right corner. Mounted once in the shell. */
export function AdminToaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      aria-live="polite"
      role="region"
      aria-label="Notifications"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastCard({
  toast,
  onDismiss
}: {
  toast: Toast;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (toast.duration <= 0) return;
    const id = window.setTimeout(onDismiss, toast.duration);
    return () => window.clearTimeout(id);
  }, [toast.duration, toast.id, onDismiss]);

  const tone = TONE_STYLES[toast.tone];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, transition: { duration: 0.18 } }}
      transition={{ duration: 0.28, ease: defaultEasing }}
      className="pointer-events-auto relative flex gap-3 overflow-hidden rounded-lg border border-ink/12 bg-paper px-4 py-3 shadow-[0_12px_40px_-12px_rgba(26,23,20,0.3)]"
    >
      <span
        className={cn('absolute inset-y-0 left-0 w-1', tone.bar)}
        aria-hidden
      />
      <svg
        viewBox="0 0 24 24"
        className={cn('mt-0.5 h-4 w-4 shrink-0', tone.glyph)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {GLYPHS[toast.tone]}
      </svg>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-ink">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-[12px] leading-snug text-ink/60">
            {toast.description}
          </p>
        )}
        {toast.action && (
          <div className="mt-1.5">
            {toast.action.href ? (
              <Link
                href={toast.action.href}
                onClick={onDismiss}
                className="text-[12px] font-medium text-clay hover:underline"
              >
                {toast.action.label}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick?.();
                  onDismiss();
                }}
                className="text-[12px] font-medium text-clay hover:underline"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="-mr-1 -mt-1 h-6 w-6 shrink-0 rounded text-ink/35 hover:bg-ink/5 hover:text-ink"
      >
        ×
      </button>
    </motion.div>
  );
}
