'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react';
import { Modal } from './Drawer';
import { cn } from '@/lib/cn';

export type ConfirmOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  requireText?: string;
};

type ConfirmContextValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

/**
 * Promise-based confirmation dialogs. Wrap a subtree in `<ConfirmProvider>`
 * then `const ok = await confirm({...})` anywhere below it.
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConfirmOptions | null>(null);
  const [typed, setTyped] = useState('');
  const resolveRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    setState(options);
    setTyped('');
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
    });
  }, []);

  const close = useCallback((value: boolean) => {
    resolveRef.current?.(value);
    resolveRef.current = null;
    setState(null);
  }, []);

  const value = useMemo(() => ({ confirm }), [confirm]);
  const blocked = Boolean(state?.requireText) && typed.trim() !== state?.requireText;

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Modal
        open={state !== null}
        onClose={() => close(false)}
        title={state?.title ?? ''}
        eyebrow="Please confirm"
        widthClass="w-full max-w-md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => close(false)}
              className="rounded-md border border-ink/15 px-4 py-2 text-[12.5px] text-ink/75 hover:bg-ink/5"
            >
              {state?.cancelLabel ?? 'Cancel'}
            </button>
            <button
              type="button"
              disabled={blocked}
              onClick={() => close(true)}
              className={cn(
                'rounded-md px-4 py-2 text-[12.5px] font-medium text-paper transition-colors disabled:opacity-40 disabled:cursor-not-allowed',
                state?.tone === 'danger'
                  ? 'bg-[#a6461f] hover:bg-[#8a3413]'
                  : 'bg-ink hover:bg-night'
              )}
            >
              {state?.confirmLabel ?? 'Confirm'}
            </button>
          </div>
        }
      >
        {state?.description && (
          <p className="text-[13px] leading-relaxed text-ink/70">{state.description}</p>
        )}
        {state?.requireText && (
          <div className="mt-4">
            <label className="text-[11.5px] text-ink/55">
              Type <span className="font-mono text-ink">{state.requireText}</span> to continue
            </label>
            <input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-ink/15 bg-paper px-3 py-2 text-[13px] focus:border-ink/40 focus:outline-none"
            />
          </div>
        )}
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): (options: ConfirmOptions) => Promise<boolean> {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    return async () => {
      if (typeof window !== 'undefined') {
        return window.confirm('Are you sure?');
      }
      return false;
    };
  }
  return ctx.confirm;
}
