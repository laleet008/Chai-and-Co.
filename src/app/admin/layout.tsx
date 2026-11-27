import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminProviders } from '@/components/admin/layout/AdminProviders';
import { AdminShell } from '@/components/admin/layout/AdminShell';

export const metadata: Metadata = {
  title: {
    default: 'Merchant console',
    template: '%s · Chai & Co. Console'
  },
  description: 'Back-office console for the Chai & Co. single-estate tea store.',
  robots: { index: false, follow: false }
};

/**
 * Every `/admin/*` route is wrapped in the console provider stack and shell.
 * `AdminShell` renders the login route bare and guards the rest.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminProviders>
      <AdminShell>{children}</AdminShell>
    </AdminProviders>
  );
}
