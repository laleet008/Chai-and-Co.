'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppProviders } from './AppProviders';
import { Nav } from './Nav';
import { Footer } from './Footer';
import { Grain } from './Grain';
import { MobileMenuShell } from './MobileMenuShell';
import ClientOnly from './ClientOnly';

/**
 * Chooses the chrome for the current route tree.
 *
 * The storefront (marketing + shop + account) renders the editorial Nav,
 * Footer, cart drawer and loading screen. The merchant back-office at
 * `/admin/*` deliberately opts out of all of that and mounts its own shell, so
 * it never inherits the storefront header or the fly-to-cart layer.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isConsole = pathname?.startsWith('/admin') ?? false;

  if (isConsole) {
    return <>{children}</>;
  }

  return (
    <AppProviders>
      <ClientOnly>
        <Nav />
        <MobileMenuShell />
      </ClientOnly>
      <main id="main-content">{children}</main>
      <Footer />
      <Grain />
    </AppProviders>
  );
}
