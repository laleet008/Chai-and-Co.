'use client';

/**
 * Merchant preferences and store settings.
 *
 * Persisted to `localStorage` so the Settings page and the shell (sidebar
 * state, table density, default date range) survive reloads. Safe-storage
 * wrapped, and explicit-versioned for forward migration.
 */

import { create } from 'zustand';
import { ADMIN_PREFS_KEY, DEFAULT_TARGETS } from '@/lib/admin/constants';
import { resolvePreset, type RangePreset } from '@/lib/admin/date';

export type TableDensity = 'comfortable' | 'compact';
export type ThemeAccent = 'clay' | 'jade' | 'gold' | 'indigo';

export type StoreSettings = {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  timezone: string;
  currency: 'NPR';
  freeShippingThreshold: number;
  lowStockThreshold: number;
  taxPercent: number;
  orderPrefix: string;
  autoArchiveDays: number;
};

export type NotificationSettings = {
  newOrderEmail: boolean;
  newOrderPush: boolean;
  lowStockEmail: boolean;
  reviewEmail: boolean;
  weeklyDigest: boolean;
  paymentFailedEmail: boolean;
};

export type Targets = typeof DEFAULT_TARGETS;

export type AdminPreferencesState = {
  version: number;
  sidebarCollapsed: boolean;
  density: TableDensity;
  defaultRange: RangePreset;
  accent: ThemeAccent;
  settings: StoreSettings;
  notifications: NotificationSettings;
  targets: Targets;
  initialized: boolean;

  ensureInitialized: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (value: boolean) => void;
  setDensity: (density: TableDensity) => void;
  setDefaultRange: (range: RangePreset) => void;
  setAccent: (accent: ThemeAccent) => void;
  updateSettings: (patch: Partial<StoreSettings>) => void;
  updateNotifications: (patch: Partial<NotificationSettings>) => void;
  updateTargets: (patch: Partial<Targets>) => void;
  reset: () => void;
};

const PREFS_VERSION = 1;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Chai & Co.',
  supportEmail: 'help@chaiandco.example',
  supportPhone: '+977 1 552 0000',
  timezone: 'Asia/Kathmandu',
  currency: 'NPR',
  freeShippingThreshold: 3000,
  lowStockThreshold: 12,
  taxPercent: 0,
  orderPrefix: 'CH',
  autoArchiveDays: 30
};

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  newOrderEmail: true,
  newOrderPush: true,
  lowStockEmail: true,
  reviewEmail: true,
  weeklyDigest: false,
  paymentFailedEmail: true
};

type PersistedPrefs = Pick<
  AdminPreferencesState,
  | 'version'
  | 'sidebarCollapsed'
  | 'density'
  | 'defaultRange'
  | 'accent'
  | 'settings'
  | 'notifications'
  | 'targets'
>;

function baseState(): Omit<AdminPreferencesState, PersistableKeys> {
  return {
    version: PREFS_VERSION,
    sidebarCollapsed: false,
    density: 'comfortable',
    defaultRange: '30d',
    accent: 'clay',
    settings: { ...DEFAULT_STORE_SETTINGS },
    notifications: { ...DEFAULT_NOTIFICATION_SETTINGS },
    targets: { ...DEFAULT_TARGETS },
    initialized: false
  };
}

type PersistableKeys =
  | 'ensureInitialized'
  | 'toggleSidebar'
  | 'setSidebarCollapsed'
  | 'setDensity'
  | 'setDefaultRange'
  | 'setAccent'
  | 'updateSettings'
  | 'updateNotifications'
  | 'updateTargets'
  | 'reset';

export const useAdminPreferences = create<AdminPreferencesState>()((
  set,
  get
) => {
  const persist = (): void => {
    if (typeof window === 'undefined') return;
    try {
      const s = get();
      const payload: PersistedPrefs = {
        version: s.version,
        sidebarCollapsed: s.sidebarCollapsed,
        density: s.density,
        defaultRange: s.defaultRange,
        accent: s.accent,
        settings: s.settings,
        notifications: s.notifications,
        targets: s.targets
      };
      window.localStorage.setItem(ADMIN_PREFS_KEY, JSON.stringify(payload));
    } catch {
      /* ignore quota / private mode */
    }
  };

  return {
    ...baseState(),

    ensureInitialized: () => {
      if (get().initialized) return;
      if (typeof window === 'undefined') return;
      try {
        const raw = window.localStorage.getItem(ADMIN_PREFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedPrefs>;
          set({
            ...baseState(),
            ...parsed,
            settings: { ...DEFAULT_STORE_SETTINGS, ...(parsed.settings ?? {}) },
            notifications: {
              ...DEFAULT_NOTIFICATION_SETTINGS,
              ...(parsed.notifications ?? {})
            },
            targets: { ...DEFAULT_TARGETS, ...(parsed.targets ?? {}) },
            initialized: true
          });
          return;
        }
      } catch {
        /* ignore */
      }
      set({ initialized: true });
    },

    toggleSidebar: () => {
      set({ sidebarCollapsed: !get().sidebarCollapsed });
      persist();
    },

    setSidebarCollapsed: (value) => {
      set({ sidebarCollapsed: value });
      persist();
    },

    setDensity: (density) => {
      set({ density });
      persist();
    },

    setDefaultRange: (range) => {
      set({ defaultRange: range });
      persist();
    },

    setAccent: (accent) => {
      set({ accent });
      persist();
    },

    updateSettings: (patch) => {
      set({ settings: { ...get().settings, ...patch } });
      persist();
    },

    updateNotifications: (patch) => {
      set({ notifications: { ...get().notifications, ...patch } });
      persist();
    },

    updateTargets: (patch) => {
      set({ targets: { ...get().targets, ...patch } });
      persist();
    },

    reset: () => {
      set({ ...baseState(), initialized: true });
      persist();
    }
  };
});

/** Convenience helper: resolve a preset into concrete from/to dates. */
export function defaultRangeDates(preset: RangePreset) {
  return resolvePreset(preset);
}
