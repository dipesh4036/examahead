"use client";

import * as React from "react";
import type { EligibilityState } from "@/components/shared/status-badges";
import type {
  DashboardLocale,
  DepartmentCode,
} from "@/features/dashboard/types";
import type { DashboardPreferences } from "@/features/workspace/types";

interface UiPreferencesContextValue {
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
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  selectedJobId: string | null;
  setSelectedJobId: (id: string | null) => void;
  dashboardPrefs: DashboardPreferences;
  updateDashboardPrefs: (patch: Partial<DashboardPreferences>) => void;
  resetDemoData: () => void;
}

const UiPreferencesContext =
  React.createContext<UiPreferencesContextValue | null>(null);

const STORAGE_LOCALE = "examahead:locale";
const STORAGE_SIDEBAR = "examahead:sidebar-collapsed";
const PREFS_EVENT = "examahead:prefs-change";

const EMPTY_DASHBOARD_PREFS: DashboardPreferences = {
  defaultJobView: "list",
  showHeritageMotif: true,
  compactTables: false,
};

function subscribePrefs(callback: () => void) {
  window.addEventListener(PREFS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PREFS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readRawKey(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function UiPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const rawLocale = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_LOCALE),
    () => "en"
  );
  const locale: DashboardLocale = rawLocale === "gu" ? "gu" : "en";

  const rawSidebar = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_SIDEBAR),
    () => ""
  );
  const sidebarCollapsed = rawSidebar === "true";

  const [dashboardPrefs, setDashboardPrefs] =
    React.useState<DashboardPreferences>(EMPTY_DASHBOARD_PREFS);
  const [activeNavId, setActiveNavId] = React.useState("overview");
  const [departmentFilter, setDepartmentFilter] =
    React.useState<DepartmentCode>("ALL");
  const [eligibilityFilter, setEligibilityFilter] = React.useState<
    EligibilityState | "ALL"
  >("ALL");
  const [savedOnly, setSavedOnly] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [selectedJobId, setSelectedJobId] = React.useState<string | null>(null);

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

  const updateDashboardPrefs = React.useCallback(
    (patch: Partial<DashboardPreferences>) => {
      setDashboardPrefs((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const resetDemoData = React.useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_LOCALE);
      window.localStorage.removeItem(STORAGE_SIDEBAR);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = React.useMemo<UiPreferencesContextValue>(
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
      commandOpen,
      setCommandOpen,
      selectedJobId,
      setSelectedJobId,
      dashboardPrefs,
      updateDashboardPrefs,
      resetDemoData,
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
      commandOpen,
      selectedJobId,
      dashboardPrefs,
      updateDashboardPrefs,
      resetDemoData,
    ]
  );

  return (
    <UiPreferencesContext.Provider value={value}>
      {children}
    </UiPreferencesContext.Provider>
  );
}

export function useUiPreferences() {
  const ctx = React.useContext(UiPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useUiPreferences must be used within UiPreferencesProvider"
    );
  }
  return ctx;
}
