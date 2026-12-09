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
  readUpdateIds: string[];
  markUpdateRead: (id: string) => void;
  toggleUpdateRead: (id: string) => void;
  bookmarkedUpdateIds: string[];
  toggleUpdateBookmark: (id: string) => void;
  trackedExamIds: string[];
  toggleTrackedExam: (id: string) => void;
  savedResourceIds: string[];
  toggleSavedResource: (id: string) => void;
  completedTopicIds: string[];
  toggleCompletedTopic: (id: string) => void;
  recentResourceIds: string[];
  recordRecentResource: (id: string) => void;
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
const STORAGE_READ_UPDATES = "examahead:read-updates";
const STORAGE_BOOKMARKED_UPDATES = "examahead:bookmarked-updates";
const STORAGE_TRACKED_EXAMS = "examahead:tracked-exams";
const STORAGE_SAVED_RESOURCES = "examahead:saved-resources";
const STORAGE_COMPLETED_TOPICS = "examahead:completed-topics";
const STORAGE_RECENT_RESOURCES = "examahead:recent-resources";
const DEFAULT_BOOKMARKS = ["job-1", "job-2"];
const DEFAULT_APPLIED = ["job-2"];
const DEFAULT_READ_UPDATES = ["upd-4", "upd-5"];
const DEFAULT_BOOKMARKED_UPDATES = ["upd-1"];
const DEFAULT_TRACKED_EXAMS = ["job-1", "job-2", "job-4"];
const DEFAULT_SAVED_RESOURCES = ["syl-1", "pap-1"];
const DEFAULT_COMPLETED_TOPICS = ["t-sti-1", "t-sti-6"];
const DEFAULT_RECENT_RESOURCES = ["syl-1", "pap-1", "syl-2"];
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

function readJsonArraySnapshot(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function parseArraySnapshot(raw: string, fallback: string[]): string[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : fallback;
  } catch {
    return fallback;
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

  const appliedIds = React.useMemo<string[]>(
    () => parseArraySnapshot(rawApplied, DEFAULT_APPLIED),
    [rawApplied]
  );

  const rawReadUpdates = React.useSyncExternalStore<string>(
    subscribePrefs,
    () => readJsonArraySnapshot(STORAGE_READ_UPDATES),
    () => ""
  );
  const readUpdateIds = React.useMemo<string[]>(
    () => parseArraySnapshot(rawReadUpdates, DEFAULT_READ_UPDATES),
    [rawReadUpdates]
  );

  const rawBookmarkedUpdates = React.useSyncExternalStore<string>(
    subscribePrefs,
    () => readJsonArraySnapshot(STORAGE_BOOKMARKED_UPDATES),
    () => ""
  );
  const bookmarkedUpdateIds = React.useMemo<string[]>(
    () => parseArraySnapshot(rawBookmarkedUpdates, DEFAULT_BOOKMARKED_UPDATES),
    [rawBookmarkedUpdates]
  );

  const rawTrackedExams = React.useSyncExternalStore<string>(
    subscribePrefs,
    () => readJsonArraySnapshot(STORAGE_TRACKED_EXAMS),
    () => ""
  );
  const trackedExamIds = React.useMemo<string[]>(
    () => parseArraySnapshot(rawTrackedExams, DEFAULT_TRACKED_EXAMS),
    [rawTrackedExams]
  );

  const rawSavedResources = React.useSyncExternalStore<string>(
    subscribePrefs,
    () => readJsonArraySnapshot(STORAGE_SAVED_RESOURCES),
    () => ""
  );
  const savedResourceIds = React.useMemo<string[]>(
    () => parseArraySnapshot(rawSavedResources, DEFAULT_SAVED_RESOURCES),
    [rawSavedResources]
  );

  const rawCompletedTopics = React.useSyncExternalStore<string>(
    subscribePrefs,
    () => readJsonArraySnapshot(STORAGE_COMPLETED_TOPICS),
    () => ""
  );
  const completedTopicIds = React.useMemo<string[]>(
    () => parseArraySnapshot(rawCompletedTopics, DEFAULT_COMPLETED_TOPICS),
    [rawCompletedTopics]
  );

  const rawRecentResources = React.useSyncExternalStore<string>(
    subscribePrefs,
    () => readJsonArraySnapshot(STORAGE_RECENT_RESOURCES),
    () => ""
  );
  const recentResourceIds = React.useMemo<string[]>(
    () => parseArraySnapshot(rawRecentResources, DEFAULT_RECENT_RESOURCES),
    [rawRecentResources]
  );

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

  const markUpdateRead = React.useCallback(
    (id: string) => {
      if (readUpdateIds.includes(id)) return;
      const next = [...readUpdateIds, id];
      try {
        window.localStorage.setItem(STORAGE_READ_UPDATES, JSON.stringify(next));
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [readUpdateIds]
  );

  const toggleUpdateRead = React.useCallback(
    (id: string) => {
      const next = readUpdateIds.includes(id)
        ? readUpdateIds.filter((item) => item !== id)
        : [...readUpdateIds, id];
      try {
        window.localStorage.setItem(STORAGE_READ_UPDATES, JSON.stringify(next));
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [readUpdateIds]
  );

  const toggleUpdateBookmark = React.useCallback(
    (id: string) => {
      const next = bookmarkedUpdateIds.includes(id)
        ? bookmarkedUpdateIds.filter((item) => item !== id)
        : [...bookmarkedUpdateIds, id];
      try {
        window.localStorage.setItem(
          STORAGE_BOOKMARKED_UPDATES,
          JSON.stringify(next)
        );
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [bookmarkedUpdateIds]
  );

  const toggleTrackedExam = React.useCallback(
    (id: string) => {
      const next = trackedExamIds.includes(id)
        ? trackedExamIds.filter((item) => item !== id)
        : [...trackedExamIds, id];
      try {
        window.localStorage.setItem(STORAGE_TRACKED_EXAMS, JSON.stringify(next));
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [trackedExamIds]
  );

  const toggleSavedResource = React.useCallback(
    (id: string) => {
      const next = savedResourceIds.includes(id)
        ? savedResourceIds.filter((item) => item !== id)
        : [...savedResourceIds, id];
      try {
        window.localStorage.setItem(STORAGE_SAVED_RESOURCES, JSON.stringify(next));
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [savedResourceIds]
  );

  const toggleCompletedTopic = React.useCallback(
    (id: string) => {
      const next = completedTopicIds.includes(id)
        ? completedTopicIds.filter((item) => item !== id)
        : [...completedTopicIds, id];
      try {
        window.localStorage.setItem(STORAGE_COMPLETED_TOPICS, JSON.stringify(next));
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [completedTopicIds]
  );

  const recordRecentResource = React.useCallback(
    (id: string) => {
      const next = [id, ...recentResourceIds.filter((item) => item !== id)].slice(0, 6);
      try {
        window.localStorage.setItem(STORAGE_RECENT_RESOURCES, JSON.stringify(next));
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [recentResourceIds]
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
      readUpdateIds,
      markUpdateRead,
      toggleUpdateRead,
      bookmarkedUpdateIds,
      toggleUpdateBookmark,
      trackedExamIds,
      toggleTrackedExam,
      savedResourceIds,
      toggleSavedResource,
      completedTopicIds,
      toggleCompletedTopic,
      recentResourceIds,
      recordRecentResource,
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
      readUpdateIds,
      markUpdateRead,
      toggleUpdateRead,
      bookmarkedUpdateIds,
      toggleUpdateBookmark,
      trackedExamIds,
      toggleTrackedExam,
      savedResourceIds,
      toggleSavedResource,
      completedTopicIds,
      toggleCompletedTopic,
      recentResourceIds,
      recordRecentResource,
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
