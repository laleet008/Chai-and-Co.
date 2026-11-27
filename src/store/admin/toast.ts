'use client';

/**
 * Toast queue for transient feedback ("Order marked shipped", "Export ready").
 *
 * Auto-dismisses after a per-toast duration. Rendered by `AdminToaster`.
 */

import { create } from 'zustand';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

export type Toast = {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
  duration: number;
  action?: { label: string; href?: string; onClick?: () => void };
};

export type ToastInput = {
  tone?: ToastTone;
  title: string;
  description?: string;
  duration?: number;
  action?: Toast['action'];
};

export type ToastState = {
  toasts: Toast[];
  push: (input: ToastInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
};

const DEFAULT_DURATION = 4200;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (input) => {
    const id = `toast-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const toast: Toast = {
      id,
      tone: input.tone ?? 'info',
      title: input.title,
      description: input.description,
      duration: input.duration ?? DEFAULT_DURATION,
      action: input.action,
    };
    set((s) => ({ toasts: [...s.toasts, toast].slice(-5) }));
    return id;
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  clear: () => set({ toasts: [] }),
}));

/** Imperative helpers so non-component code can raise toasts. */
export const toast = {
  info: (title: string, description?: string) =>
    useToastStore.getState().push({ tone: 'info', title, description }),
  success: (title: string, description?: string) =>
    useToastStore.getState().push({ tone: 'success', title, description }),
  warning: (title: string, description?: string) =>
    useToastStore.getState().push({ tone: 'warning', title, description }),
  error: (title: string, description?: string) =>
    useToastStore.getState().push({ tone: 'danger', title, description }),
  custom: (input: ToastInput) => useToastStore.getState().push(input),
};
