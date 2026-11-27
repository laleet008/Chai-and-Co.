'use client';

import type { ReactNode } from 'react';
import {
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter
} from '@/components/ui/Dialog';
import { cn } from '@/lib/cn';

/**
 * Slide-over panel built on the storefront `Dialog` primitive, with a
 * consistent admin header/body/footer layout.
 */
export function Drawer({
  open,
  onClose,
  title,
  eyebrow,
  footer,
  children,
  widthClass,
  className
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  footer?: ReactNode;
  children: ReactNode;
  widthClass?: string;
  className?: string;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      side="right"
      widthClass={widthClass ?? 'w-full md:w-[560px]'}
      className={className}
    >
      <DialogHeader title={title} onClose={onClose} eyebrow={eyebrow} />
      <DialogBody className="px-6 md:px-8 py-5">{children}</DialogBody>
      {footer && <DialogFooter>{footer}</DialogFooter>}
    </Dialog>
  );
}

/**
 * Centered modal built on the same primitive — used for short focused tasks
 * like editing a reorder point or confirming a refund.
 */
export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  footer,
  children,
  widthClass = 'w-full max-w-lg'
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  footer?: ReactNode;
  children: ReactNode;
  widthClass?: string;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      side="center"
      widthClass={widthClass}
      className="h-auto max-h-[85dvh] rounded-lg overflow-hidden"
    >
      <DialogHeader title={title} onClose={onClose} eyebrow={eyebrow} />
      <DialogBody className="px-6 py-5">{children}</DialogBody>
      {footer && <DialogFooter>{footer}</DialogFooter>}
    </Dialog>
  );
}

/** Right-aligned action row used inside modals — convenience wrapper. */
export function ModalActions({ children }: { children: ReactNode }) {
  return (
    <div className={cn('flex items-center justify-end gap-2')}>{children}</div>
  );
}
