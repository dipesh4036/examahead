"use client";

import * as React from "react";
import type { EligibilityState } from "@/components/shared/status-badges";
import { MOCK_NOTIFICATIONS } from "@/features/dashboard/data/mock-data";
import type {
  DashboardLocale,
  DepartmentCode,
  NotificationEntry,
} from "@/features/dashboard/types";

interface DashboardContextValue {
  locale: DashboardLocale;
  setLocale: (locale: DashboardLocale) => void;
  toggleLocale: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  activeNavId: string;
  setActiveNavId: (id: string) => void;
  departmentFilter: DepartmentCode;
  setDepartmentFilter: (dept: DepartmentCode) => void;
  eligibilityFilter: EligibilityState | "ALL";
  setEligibilityFilter: (state: EligibilityState | "ALL") => void;
  savedOnly: boolean;
  setSavedOnly: (saved: boolean) => void;
  bookmarkedIds: string[];
  toggleBookmark: (id: string) => void;
  appliedIds: string[];
  toggleApplied: (id: string) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  selectedJobId: string | null;
  setSelectedJobId: (id: string | null) => void;
  notifications: NotificationEntry[];
  markAllNotificationsRead: () => void;
}

const DashboardContext = React.createContext<DashboardContextValue | null>(null);

const STORAGE_LOCALE = "examahead:locale";
const STORAGE_SIDEBAR = "examahead:sidebar-collapsed";
const STORAGE_BOOKMARKS = "examahead:bookmarks";
const STORAGE_APPLIED = "examahead:applied";
const DEFAULT_BOOKMARKS = ["job-1", "job-2"];
const DEFAULT_APPLIED = ["job-2"];
const PREFS_EVENT = "examahead:prefs-change";

function subscribePrefs(callback: () => void) {
  window.addEventListener(PREFS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PREFS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readLocaleSnapshot(): DashboardLocale {
  try {
    const val = window.localStorage.getItem(STORAGE_LOCALE);
    return val === "gu" ? "gu" : "en";
  } catch {
    return "en";
  }
}

function readSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_SIDEBAR) === "true";
  } catch {
    return false;
  }
}

function readBookmarksRawSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_BOOKMARKS) ?? "";
  } catch {
    return "";
  }
}

function readAppliedRawSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_APPLIED) ?? "";
  } catch {
    return "";
  }
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const locale = React.useSyncExternalStore<DashboardLocale>(
    subscribePrefs,
    readLocaleSnapshot,
    () => "en"
  );
  const sidebarCollapsed = React.useSyncExternalStore<boolean>(
    subscribePrefs,
    readSidebarSnapshot,
    () => false
  );
  const rawBookmarks = React.useSyncExternalStore<string>(
    subscribePrefs,
    readBookmarksRawSnapshot,
    () => ""
  );
  const rawApplied = React.useSyncExternalStore<string>(
    subscribePrefs,
    readAppliedRawSnapshot,
    () => ""
  );

  const bookmarkedIds = React.useMemo<string[]>(() => {
    if (!rawBookmarks) return DEFAULT_BOOKMARKS;
    try {
      const parsed = JSON.parse(rawBookmarks);
      return Array.isArray(parsed)
        ? parsed.filter((x): x is string => typeof x === "string")
        : DEFAULT_BOOKMARKS;
    } catch {
      return DEFAULT_BOOKMARKS;
    }
  }, [rawBookmarks]);

  const appliedIds = React.useMemo<string[]>(() => {
    if (!rawApplied) return DEFAULT_APPLIED;
    try {
      const parsed = JSON.parse(rawApplied);
      return Array.isArray(parsed)
        ? parsed.filter((x): x is string => typeof x === "string")
        : DEFAULT_APPLIED;
    } catch {
      return DEFAULT_APPLIED;
    }
  }, [rawApplied]);

  const [activeNavId, setActiveNavId] = React.useState("overview");
  const [departmentFilter, setDepartmentFilter] =
    React.useState<DepartmentCode>("ALL");
  const [eligibilityFilter, setEligibilityFilter] = React.useState<
    EligibilityState | "ALL"
  >("ALL");
  const [savedOnly, setSavedOnly] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [selectedJobId, setSelectedJobId] = React.useState<string | null>(null);
  const [notifications, setNotifications] =
    React.useState<NotificationEntry[]>(MOCK_NOTIFICATIONS);

  // Global Cmd+K / Ctrl+K shortcut for search palette
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const setLocale = React.useCallback((next: DashboardLocale) => {
    try {
      window.localStorage.setItem(STORAGE_LOCALE, next);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleLocale = React.useCallback(() => {
    setLocale(locale === "en" ? "gu" : "en");
  }, [locale, setLocale]);

  const setSidebarCollapsed = React.useCallback((collapsed: boolean) => {
    try {
      window.localStorage.setItem(STORAGE_SIDEBAR, String(collapsed));
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleBookmark = React.useCallback(
    (id: string) => {
      const next = bookmarkedIds.includes(id)
        ? bookmarkedIds.filter((item) => item !== id)
        : [...bookmarkedIds, id];
      try {
        window.localStorage.setItem(STORAGE_BOOKMARKS, JSON.stringify(next));
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [bookmarkedIds]
  );

  const toggleApplied = React.useCallback(
    (id: string) => {
      const next = appliedIds.includes(id)
        ? appliedIds.filter((item) => item !== id)
        : [...appliedIds, id];
      try {
        window.localStorage.setItem(STORAGE_APPLIED, JSON.stringify(next));
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [appliedIds]
  );

  const markAllNotificationsRead = React.useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const value = React.useMemo<DashboardContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      sidebarCollapsed,
      setSidebarCollapsed,
      activeNavId,
      setActiveNavId,
      departmentFilter,
      setDepartmentFilter,
      eligibilityFilter,
      setEligibilityFilter,
      savedOnly,
      setSavedOnly,
      bookmarkedIds,
      toggleBookmark,
      appliedIds,
      toggleApplied,
      commandOpen,
      setCommandOpen,
      selectedJobId,
      setSelectedJobId,
      notifications,
      markAllNotificationsRead,
    }),
    [
      locale,
      setLocale,
      toggleLocale,
      sidebarCollapsed,
      setSidebarCollapsed,
      activeNavId,
      departmentFilter,
      eligibilityFilter,
      savedOnly,
      bookmarkedIds,
      toggleBookmark,
      appliedIds,
      toggleApplied,
      commandOpen,
      selectedJobId,
      notifications,
      markAllNotificationsRead,
    ]
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = React.useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return ctx;
}
