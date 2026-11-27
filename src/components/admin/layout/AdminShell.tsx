'use client';

/**
 * Merchant console shell.
 *
 * Renders a fixed, collapsible sidebar driven by `ADMIN_NAV`, a sticky top bar
 * with breadcrumb / global search / notifications / user menu, and a mobile
 * drawer nav. Also owns the auth guard: unauthenticated visitors are pushed to
 * `/admin/login`, and the login route itself renders bare.
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { defaultEasing } from '@/lib/motion';
import { useAdminAuth } from '@/store/admin/auth';
import { useAdminPreferences } from '@/store/admin/preferences';
import { useAdminBootstrap, useHotkey } from '@/lib/admin/hooks';
import { ROLE_META } from '@/lib/admin/permissions';
import { ADMIN_NAV, findNavItem, isNavItemActive, type AdminNavItem } from './AdminNav';
import { ADMIN_ICON_MAP, BellIcon, CollapseIcon, LogoutIcon, ProfileIcon, SettingsIcon } from './AdminIcons';
import { CommandPalette } from './CommandPalette';
import { useAdminBadges } from './useAdminBadges';
import { useConfirm } from '@/components/admin/ui';
import { MenuIcon, CloseIcon, WordmarkMark, SearchIcon } from '@/components/ui/Icons';
import type { Permission } from '@/lib/admin/types';

/* ------------------------------------------------------------------ */
/* Auth guard                                                         */
/* ------------------------------------------------------------------ */

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === '/admin/login';
  const { ready } = useAdminBootstrap();
  const user = useAdminAuth((s) => s.user);

  useEffect(() => {
    if (!ready) return;
    if (!user && !isLogin) router.replace('/admin/login');
    if (user && isLogin) router.replace('/admin/dashboard');
  }, [ready, user, isLogin, router]);

  if (isLogin) return <>{children}</>;

  if (!ready) return <BootSplash />;
  if (!user) return <BootSplash muted />;

  return <AdminChrome>{children}</AdminChrome>;
}

function BootSplash({ muted }: { muted?: boolean }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper">
      <div className="flex flex-col items-center gap-4">
        <WordmarkMark className="h-8 w-8 text-clay" />
        <div className="flex items-center gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink/30"
              style={{ animationDelay: `${i * 140}ms` }}
            />
          ))}
        </div>
        {!muted && (
          <p className="small-caps text-[10px] tracking-[0.2em] text-ink/40">
            Opening the console
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Chrome                                                             */
/* ------------------------------------------------------------------ */

function AdminChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const user = useAdminAuth((s) => s.user);
  const collapsed = useAdminPreferences((s) => s.sidebarCollapsed);
  const toggleSidebar = useAdminPreferences((s) => s.toggleSidebar);
  const badges = useAdminBadges();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const confirm = useConfirm();
  const logout = useAdminAuth((s) => s.logout);
  const router = useRouter();

  useHotkey('meta+k', () => setCmdOpen((o) => !o));

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const can = useAdminAuth((s) => s.can);
  const sections = useMemo(
    () =>
      ADMIN_NAV.map((section) => ({
        ...section,
        items: section.items.filter((item) => can(item.permission as Permission))
      })).filter((section) => section.items.length > 0),
    [can]
  );

  const current = findNavItem(pathname);

  async function handleLogout() {
    const ok = await confirm({
      title: 'Sign out of the console?',
      description: 'You can sign back in with any demo account.',
      confirmLabel: 'Sign out',
      tone: 'danger'
    });
    if (!ok) return;
    logout();
    router.push('/admin/login');
  }

  return (
    <div className="min-h-screen bg-cream/40 text-ink">
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-ink/10 bg-paper transition-[width] duration-300 ease-weighted lg:flex',
          collapsed ? 'w-[76px]' : 'w-[248px]'
        )}
      >
        <SidebarBrand collapsed={collapsed} />
        <SidebarNav sections={sections} collapsed={collapsed} badges={badges} pathname={pathname} />
        <SidebarFooter
          collapsed={collapsed}
          onToggle={toggleSidebar}
          onLogout={handleLogout}
          user={user}
        />
      </aside>

      {/* Mobile drawer nav */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: defaultEasing }}
          >
            <div
              className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
              aria-hidden
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.32, ease: defaultEasing }}
              className="relative z-10 flex h-full w-[280px] max-w-[82vw] flex-col border-r border-ink/10 bg-paper"
            >
              <div className="flex items-center justify-between px-4 py-4">
                <SidebarBrand collapsed={false} compact />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md p-1.5 text-ink/60 hover:bg-ink/5"
                  aria-label="Close navigation"
                >
                  <CloseIcon className="h-5 w-5" />
                </button>
              </div>
              <SidebarNav sections={sections} collapsed={false} badges={badges} pathname={pathname} />
              <button
                type="button"
                onClick={handleLogout}
                className="mt-auto flex items-center gap-3 border-t border-ink/10 px-4 py-4 text-[13px] text-ink/70 hover:bg-ink/5"
              >
                <LogoutIcon className="h-4 w-4" />
                Sign out
              </button>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding] duration-300 ease-weighted',
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]'
        )}
      >
        <TopBar
          current={current}
          user={user}
          onMenu={() => setMobileOpen(true)}
          onSearch={() => setCmdOpen(true)}
          onLogout={handleLogout}
        />
        <main className="flex-1 px-4 pb-16 pt-5 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sidebar pieces                                                     */
/* ------------------------------------------------------------------ */

function SidebarBrand({ collapsed, compact }: { collapsed: boolean; compact?: boolean }) {
  return (
    <Link
      href="/admin/dashboard"
      className={cn(
        'flex items-center gap-3 border-b border-ink/10 px-4 py-4',
        collapsed && !compact && 'justify-center px-0'
      )}
      aria-label="Chai & Co. console home"
    >
      <WordmarkMark className="h-7 w-7 shrink-0 text-clay" />
      {(!collapsed || compact) && (
        <span className="min-w-0">
          <span className="block font-serif text-[15px] leading-tight text-ink">
            Chai &amp; Co.
          </span>
          <span className="block text-[10px] uppercase tracking-[0.16em] text-ink/40">
            Merchant console
          </span>
        </span>
      )}
    </Link>
  );
}

function SidebarNav({
  sections,
  collapsed,
  badges,
  pathname
}: {
  sections: { id: string; label: string; items: AdminNavItem[] }[];
  collapsed: boolean;
  badges: ReturnType<typeof useAdminBadges>;
  pathname: string;
}) {
  return (
    <nav className="flex-1 overflow-y-auto px-2.5 py-4" aria-label="Console sections">
      {sections.map((section) => (
        <div key={section.id} className="mb-5">
          {!collapsed && (
            <p className="px-2.5 pb-2 text-[10px] uppercase tracking-[0.16em] text-ink/35">
              {section.label}
            </p>
          )}
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const Icon = ADMIN_ICON_MAP[item.icon];
              const active = isNavItemActive(pathname, item);
              const badge = item.badge ? badges[item.badge] : 0;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-[13px] transition-colors',
                      collapsed && 'justify-center px-0',
                      active
                        ? 'bg-ink/[0.06] font-medium text-ink'
                        : 'text-ink/65 hover:bg-ink/[0.035] hover:text-ink'
                    )}
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-r bg-clay"
                        aria-hidden
                      />
                    )}
                    {Icon && <Icon className="h-[18px] w-[18px] shrink-0" />}
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {!collapsed && badge > 0 && (
                      <span className="min-w-[18px] rounded-full bg-clay/12 px-1.5 py-0.5 text-center text-[10.5px] font-medium tabular-nums text-clay">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                    {collapsed && badge > 0 && (
                      <span
                        className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-clay"
                        aria-hidden
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({
  collapsed,
  onToggle,
  onLogout,
  user
}: {
  collapsed: boolean;
  onToggle: () => void;
  onLogout: () => void;
  user: ReturnType<typeof useAdminAuth.getState>['user'];
}) {
  return (
    <div className="border-t border-ink/10 p-2.5">
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          'flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-[12.5px] text-ink/55 transition-colors hover:bg-ink/[0.035] hover:text-ink',
          collapsed && 'justify-center px-0'
        )}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <CollapseIcon className={cn('h-[18px] w-[18px] shrink-0', collapsed && 'rotate-180')} />
        {!collapsed && <span>Collapse</span>}
      </button>
      <div
        className={cn(
          'mt-1 flex items-center gap-2.5 rounded-md px-1.5 py-1.5',
          collapsed && 'justify-center px-0'
        )}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-medium text-paper">
          {user?.avatarInitials ?? 'CC'}
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-medium text-ink">{user?.name}</p>
            <p className="truncate text-[10.5px] text-ink/45">
              {user ? ROLE_META[user.role].label : ''}
            </p>
          </div>
        )}
        {!collapsed && (
          <button
            type="button"
            onClick={onLogout}
            className="rounded-md p-1.5 text-ink/45 hover:bg-ink/5 hover:text-ink"
            aria-label="Sign out"
          >
            <LogoutIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Top bar                                                            */
/* ------------------------------------------------------------------ */

function TopBar({
  current,
  user,
  onMenu,
  onSearch,
  onLogout
}: {
  current: AdminNavItem | undefined;
  user: ReturnType<typeof useAdminAuth.getState>['user'];
  onMenu: () => void;
  onSearch: () => void;
  onLogout: () => void;
}) {
  const badges = useAdminBadges();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-ink/10 bg-paper/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onMenu}
        className="rounded-md p-1.5 text-ink/60 hover:bg-ink/5 lg:hidden"
        aria-label="Open navigation"
      >
        <MenuIcon className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-[0.16em] text-ink/40">
          Console / {current?.label ?? 'Overview'}
        </p>
        <h1 className="truncate font-serif text-[17px] leading-tight text-ink">
          {current?.label ?? 'Merchant console'}
        </h1>
      </div>

      <button
        type="button"
        onClick={onSearch}
        className="hidden h-9 items-center gap-2 rounded-md border border-ink/15 bg-paper px-3 text-[12.5px] text-ink/45 transition-colors hover:border-ink/30 hover:text-ink sm:flex"
      >
        <SearchIcon className="h-4 w-4" />
        <span>Search…</span>
        <kbd className="ml-2 rounded border border-ink/15 px-1.5 py-0.5 text-[10px] text-ink/45">
          ⌘K
        </kbd>
      </button>

      <button
        type="button"
        onClick={onSearch}
        className="rounded-md p-2 text-ink/60 hover:bg-ink/5 sm:hidden"
        aria-label="Search"
      >
        <SearchIcon className="h-5 w-5" />
      </button>

      <Link
        href="/admin/notifications"
        className="relative rounded-md p-2 text-ink/60 hover:bg-ink/5"
        aria-label={`Notifications${badges.unread ? `, ${badges.unread} unread` : ''}`}
      >
        <BellIcon className="h-5 w-5" />
        {badges.unread > 0 && (
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-clay px-1 text-[9.5px] font-medium text-paper">
            {badges.unread > 9 ? '9+' : badges.unread}
          </span>
        )}
      </Link>

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-ink/5"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
        >
          <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[10.5px] font-medium text-paper">
            {user?.avatarInitials ?? 'CC'}
          </span>
          <span className="hidden text-[12.5px] text-ink/70 md:block">
            {user?.name?.split(' ')[0]}
          </span>
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: defaultEasing }}
              className="absolute right-0 mt-2 w-56 overflow-hidden rounded-lg border border-ink/12 bg-paper py-1 shadow-[0_24px_60px_-24px_rgba(26,23,20,0.5)]"
              role="menu"
            >
              <div className="border-b border-ink/10 px-3 py-2.5">
                <p className="truncate text-[13px] font-medium text-ink">{user?.name}</p>
                <p className="truncate text-[11px] text-ink/45">{user?.email}</p>
                {user && (
                  <p className="mt-1 inline-block rounded-full bg-cream px-2 py-0.5 text-[10px] text-ink/60">
                    {ROLE_META[user.role].label}
                  </p>
                )}
              </div>
              <MenuLink href="/admin/profile" icon={<ProfileIcon className="h-4 w-4" />}>
                Your profile
              </MenuLink>
              <MenuLink href="/admin/settings" icon={<SettingsIcon className="h-4 w-4" />}>
                Store settings
              </MenuLink>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left text-[12.5px] text-ink/75 hover:bg-ink/5"
                role="menuitem"
              >
                <LogoutIcon className="h-4 w-4" />
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

function MenuLink({
  href,
  icon,
  children
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-3 py-2 text-[12.5px] text-ink/75 hover:bg-ink/5"
      role="menuitem"
    >
      {icon}
      {children}
    </Link>
  );
}
