'use client';

import type { ReactNode } from 'react';
import { ConfirmProvider, AdminToaster } from '@/components/admin/ui';

/**
 * Client-side provider stack for every `/admin/*` route: promise-based
 * confirmations plus the toast queue. Data + auth + preference stores are
 * bootstrapped by `AdminShell` (through `useAdminBootstrap`) so this stays a
 * thin, serialisable boundary.
 */
export function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <ConfirmProvider>
      {children}
      <AdminToaster />
    </ConfirmProvider>
  );
}
