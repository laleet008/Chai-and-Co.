'use client';

/**
 * Demo authentication for the merchant back-office.
 *
 * Credentials live in `permissions.ts` and are validated locally — this is a
 * fictional merchant console, not a real auth system. The session persists in
 * `localStorage` behind a try/catch wrapper.
 */

import { create } from 'zustand';
import { authenticate, hasPermission } from '@/lib/admin/permissions';
import { ADMIN_AUTH_KEY } from '@/lib/admin/constants';
import type { AdminRole, AdminUser, Permission } from '@/lib/admin/types';

export type AuthState = {
  user: AdminUser | null;
  initialized: boolean;
  lastError: string | null;
  ensureInitialized: () => void;
  login: (
    email: string,
    password: string
  ) => { ok: true } | { ok: false; error: string };
  logout: () => void;
  updateProfile: (patch: Partial<AdminUser>) => void;
  switchRole: (role: AdminRole) => void;
  can: (permission: Permission) => boolean;
};

function loadSession(): AdminUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { user?: AdminUser };
    return parsed.user ?? null;
  } catch {
    return null;
  }
}

function saveSession(user: AdminUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (user)
      window.localStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify({ user }));
    else window.localStorage.removeItem(ADMIN_AUTH_KEY);
  } catch {
    /* ignore */
  }
}

export const useAdminAuth = create<AuthState>((set, get) => ({
  user: null,
  initialized: false,
  lastError: null,

  ensureInitialized: () => {
    if (get().initialized) return;
    set({ user: loadSession(), initialized: true });
  },

  login: (email, password) => {
    const user = authenticate(email, password);
    if (!user) {
      const error = 'Those credentials did not match any demo account.';
      set({ lastError: error });
      return { ok: false, error };
    }
    saveSession(user);
    set({ user, lastError: null });
    return { ok: true };
  },

  logout: () => {
    saveSession(null);
    set({ user: null });
  },

  updateProfile: (patch) => {
    const user = get().user;
    if (!user) return;
    const next = { ...user, ...patch };
    saveSession(next);
    set({ user: next });
  },

  switchRole: (role) => {
    const user = get().user;
    if (!user) return;
    const next = { ...user, role };
    saveSession(next);
    set({ user: next });
  },

  can: (permission) => {
    const user = get().user;
    if (!user) return false;
    return hasPermission(user.role, permission);
  }
}));
