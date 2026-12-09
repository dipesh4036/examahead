"use client";

import * as React from "react";
import type { EligibilityState } from "@/components/shared/status-badges";
import type {
  DashboardLocale,
  DepartmentCode,
} from "@/features/dashboard/types";
import { MOCK_RECRUITMENTS } from "@/features/jobs/data/mock-jobs";
import {
  DEFAULT_APPLICATIONS,
  DEFAULT_DASHBOARD_PREFS,
  DEFAULT_DOCUMENTS_CHECKLIST,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_PROFILE,
  DEFAULT_WORKSPACE_NOTIFICATIONS,
} from "@/features/workspace/data/mock-workspace";
import type {
  ApplicationStage,
  AspirantProfile,
  ChecklistDocumentItem,
  DashboardPreferences,
  DocumentChecklistStatus,
  NotificationPreferences,
  PersonalApplication,
  WorkspaceNotification,
} from "@/features/workspace/types";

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
  applications: PersonalApplication[];
  updateApplicationStage: (id: string, stage: ApplicationStage, note?: string) => void;
  updateApplicationNotes: (id: string, notes: string) => void;
  removeApplication: (id: string) => void;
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
  notifications: WorkspaceNotification[];
  toggleNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  profile: AspirantProfile;
  updateProfile: (next: AspirantProfile) => void;
  documents: ChecklistDocumentItem[];
  updateDocumentItem: (
    id: string,
    patch: { status?: DocumentChecklistStatus; expiryDateIso?: string | null; note?: string }
  ) => void;
  notificationPrefs: NotificationPreferences;
  updateNotificationPrefs: (patch: Partial<NotificationPreferences>) => void;
  dashboardPrefs: DashboardPreferences;
  updateDashboardPrefs: (patch: Partial<DashboardPreferences>) => void;
  resetDemoData: () => void;
}

const DashboardContext = React.createContext<DashboardContextValue | null>(null);

const STORAGE_LOCALE = "examahead:locale";
const STORAGE_SIDEBAR = "examahead:sidebar-collapsed";
const STORAGE_BOOKMARKS = "examahead:bookmarks";
const STORAGE_READ_UPDATES = "examahead:read-updates";
const STORAGE_BOOKMARKED_UPDATES = "examahead:bookmarked-updates";
const STORAGE_TRACKED_EXAMS = "examahead:tracked-exams";
const STORAGE_SAVED_RESOURCES = "examahead:saved-resources";
const STORAGE_COMPLETED_TOPICS = "examahead:completed-topics";
const STORAGE_RECENT_RESOURCES = "examahead:recent-resources";
const STORAGE_APPLICATIONS_V1 = "examahead:applications:v1";
const STORAGE_NOTIFICATIONS_V1 = "examahead:notifications:v1";
const STORAGE_PROFILE_V1 = "examahead:profile:v1";
const STORAGE_DOCUMENTS_V1 = "examahead:documents:v1";
const STORAGE_NOTIF_PREFS_V1 = "examahead:notif-prefs:v1";
const STORAGE_DASH_PREFS_V1 = "examahead:dash-prefs:v1";

const DEFAULT_BOOKMARKS = ["job-1", "job-2"];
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

function readRawKey(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function parseJson<T>(raw: string, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(PREFS_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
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

  const rawBookmarks = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_BOOKMARKS),
    () => ""
  );
  const bookmarkedIds = React.useMemo(
    () => parseJson<string[]>(rawBookmarks, DEFAULT_BOOKMARKS),
    [rawBookmarks]
  );

  const rawApplications = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_APPLICATIONS_V1),
    () => ""
  );
  const applications = React.useMemo(
    () => parseJson<PersonalApplication[]>(rawApplications, DEFAULT_APPLICATIONS),
    [rawApplications]
  );

  const appliedIds = React.useMemo(
    () =>
      applications
        .filter((a) => a.stage !== "interested" && a.stage !== "withdrawn")
        .map((a) => a.recruitmentId),
    [applications]
  );

  const rawReadUpdates = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_READ_UPDATES),
    () => ""
  );
  const readUpdateIds = React.useMemo(
    () => parseJson<string[]>(rawReadUpdates, DEFAULT_READ_UPDATES),
    [rawReadUpdates]
  );

  const rawBookmarkedUpdates = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_BOOKMARKED_UPDATES),
    () => ""
  );
  const bookmarkedUpdateIds = React.useMemo(
    () => parseJson<string[]>(rawBookmarkedUpdates, DEFAULT_BOOKMARKED_UPDATES),
    [rawBookmarkedUpdates]
  );

  const rawTrackedExams = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_TRACKED_EXAMS),
    () => ""
  );
  const trackedExamIds = React.useMemo(
    () => parseJson<string[]>(rawTrackedExams, DEFAULT_TRACKED_EXAMS),
    [rawTrackedExams]
  );

  const rawSavedResources = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_SAVED_RESOURCES),
    () => ""
  );
  const savedResourceIds = React.useMemo(
    () => parseJson<string[]>(rawSavedResources, DEFAULT_SAVED_RESOURCES),
    [rawSavedResources]
  );

  const rawCompletedTopics = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_COMPLETED_TOPICS),
    () => ""
  );
  const completedTopicIds = React.useMemo(
    () => parseJson<string[]>(rawCompletedTopics, DEFAULT_COMPLETED_TOPICS),
    [rawCompletedTopics]
  );

  const rawRecentResources = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_RECENT_RESOURCES),
    () => ""
  );
  const recentResourceIds = React.useMemo(
    () => parseJson<string[]>(rawRecentResources, DEFAULT_RECENT_RESOURCES),
    [rawRecentResources]
  );

  const rawNotifications = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_NOTIFICATIONS_V1),
    () => ""
  );
  const notifications = React.useMemo(
    () =>
      parseJson<WorkspaceNotification[]>(
        rawNotifications,
        DEFAULT_WORKSPACE_NOTIFICATIONS
      ),
    [rawNotifications]
  );

  const rawProfile = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_PROFILE_V1),
    () => ""
  );
  const profile = React.useMemo(
    () => parseJson<AspirantProfile>(rawProfile, DEFAULT_PROFILE),
    [rawProfile]
  );

  const rawDocuments = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_DOCUMENTS_V1),
    () => ""
  );
  const documents = React.useMemo(
    () =>
      parseJson<ChecklistDocumentItem[]>(
        rawDocuments,
        DEFAULT_DOCUMENTS_CHECKLIST
      ),
    [rawDocuments]
  );

  const rawNotifPrefs = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_NOTIF_PREFS_V1),
    () => ""
  );
  const notificationPrefs = React.useMemo(
    () =>
      parseJson<NotificationPreferences>(
        rawNotifPrefs,
        DEFAULT_NOTIFICATION_PREFS
      ),
    [rawNotifPrefs]
  );

  const rawDashPrefs = React.useSyncExternalStore(
    subscribePrefs,
    () => readRawKey(STORAGE_DASH_PREFS_V1),
    () => ""
  );
  const dashboardPrefs = React.useMemo(
    () => parseJson<DashboardPreferences>(rawDashPrefs, DEFAULT_DASHBOARD_PREFS),
    [rawDashPrefs]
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
      writeJson(STORAGE_BOOKMARKS, next);
    },
    [bookmarkedIds]
  );

  const toggleApplied = React.useCallback(
    (recruitmentId: string) => {
      const existing = applications.find(
        (a) => a.recruitmentId === recruitmentId
      );
      if (existing) {
        const nextStage: ApplicationStage =
          existing.stage === "interested" || existing.stage === "withdrawn"
            ? "applied"
            : "withdrawn";
        const updated = applications.map((a) =>
          a.id === existing.id
            ? {
                ...a,
                stage: nextStage,
                appliedDateIso:
                  nextStage === "applied"
                    ? a.appliedDateIso ?? "2026-12-09"
                    : a.appliedDateIso,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    stage: nextStage,
                    dateIso: "2026-12-09",
                    note: "Updated from recruitment details",
                  },
                ],
              }
            : a
        );
        writeJson(STORAGE_APPLICATIONS_V1, updated);
        return;
      }

      const job = MOCK_RECRUITMENTS.find((r) => r.id === recruitmentId);
      if (!job) return;
      const created: PersonalApplication = {
        id: `app-${Date.now()}`,
        recruitmentId: job.id,
        recruitmentSlug: job.slug,
        title: job.title,
        titleGu: job.titleGu,
        authorityShort: job.authorityShort,
        adNumber: job.adNumber,
        stage: "applied",
        appliedDateIso: "2026-12-09",
        notes: "",
        history: [
          {
            id: `h-${Date.now()}`,
            stage: "applied",
            dateIso: "2026-12-09",
            note: "Marked as applied",
          },
        ],
      };
      writeJson(STORAGE_APPLICATIONS_V1, [created, ...applications]);
    },
    [applications]
  );

  const updateApplicationStage = React.useCallback(
    (id: string, stage: ApplicationStage, note?: string) => {
      const updated = applications.map((a) =>
        a.id === id
          ? {
              ...a,
              stage,
              appliedDateIso:
                stage === "applied" && !a.appliedDateIso
                  ? "2026-12-09"
                  : a.appliedDateIso,
              history: [
                ...a.history,
                {
                  id: `h-${Date.now()}`,
                  stage,
                  dateIso: "2026-12-09",
                  note: note ?? `Stage updated to ${stage.replace("_", " ")}`,
                },
              ],
            }
          : a
      );
      writeJson(STORAGE_APPLICATIONS_V1, updated);
    },
    [applications]
  );

  const updateApplicationNotes = React.useCallback(
    (id: string, notes: string) => {
      const updated = applications.map((a) =>
        a.id === id ? { ...a, notes } : a
      );
      writeJson(STORAGE_APPLICATIONS_V1, updated);
    },
    [applications]
  );

  const removeApplication = React.useCallback(
    (id: string) => {
      writeJson(
        STORAGE_APPLICATIONS_V1,
        applications.filter((a) => a.id !== id)
      );
    },
    [applications]
  );

  const markUpdateRead = React.useCallback(
    (id: string) => {
      if (readUpdateIds.includes(id)) return;
      writeJson(STORAGE_READ_UPDATES, [...readUpdateIds, id]);
    },
    [readUpdateIds]
  );

  const toggleUpdateRead = React.useCallback(
    (id: string) => {
      const next = readUpdateIds.includes(id)
        ? readUpdateIds.filter((item) => item !== id)
        : [...readUpdateIds, id];
      writeJson(STORAGE_READ_UPDATES, next);
    },
    [readUpdateIds]
  );

  const toggleUpdateBookmark = React.useCallback(
    (id: string) => {
      const next = bookmarkedUpdateIds.includes(id)
        ? bookmarkedUpdateIds.filter((item) => item !== id)
        : [...bookmarkedUpdateIds, id];
      writeJson(STORAGE_BOOKMARKED_UPDATES, next);
    },
    [bookmarkedUpdateIds]
  );

  const toggleTrackedExam = React.useCallback(
    (id: string) => {
      const next = trackedExamIds.includes(id)
        ? trackedExamIds.filter((item) => item !== id)
        : [...trackedExamIds, id];
      writeJson(STORAGE_TRACKED_EXAMS, next);
    },
    [trackedExamIds]
  );

  const toggleSavedResource = React.useCallback(
    (id: string) => {
      const next = savedResourceIds.includes(id)
        ? savedResourceIds.filter((item) => item !== id)
        : [...savedResourceIds, id];
      writeJson(STORAGE_SAVED_RESOURCES, next);
    },
    [savedResourceIds]
  );

  const toggleCompletedTopic = React.useCallback(
    (id: string) => {
      const next = completedTopicIds.includes(id)
        ? completedTopicIds.filter((item) => item !== id)
        : [...completedTopicIds, id];
      writeJson(STORAGE_COMPLETED_TOPICS, next);
    },
    [completedTopicIds]
  );

  const recordRecentResource = React.useCallback(
    (id: string) => {
      const next = [id, ...recentResourceIds.filter((item) => item !== id)].slice(0, 6);
      writeJson(STORAGE_RECENT_RESOURCES, next);
    },
    [recentResourceIds]
  );

  const toggleNotificationRead = React.useCallback(
    (id: string) => {
      const updated = notifications.map((n) =>
        n.id === id ? { ...n, unread: !n.unread } : n
      );
      writeJson(STORAGE_NOTIFICATIONS_V1, updated);
    },
    [notifications]
  );

  const markAllNotificationsRead = React.useCallback(() => {
    writeJson(
      STORAGE_NOTIFICATIONS_V1,
      notifications.map((n) => ({ ...n, unread: false }))
    );
  }, [notifications]);

  const updateProfile = React.useCallback((next: AspirantProfile) => {
    writeJson(STORAGE_PROFILE_V1, next);
  }, []);

  const updateDocumentItem = React.useCallback(
    (
      id: string,
      patch: {
        status?: DocumentChecklistStatus;
        expiryDateIso?: string | null;
        note?: string;
      }
    ) => {
      const updated = documents.map((d) =>
        d.id === id ? { ...d, ...patch } : d
      );
      writeJson(STORAGE_DOCUMENTS_V1, updated);
    },
    [documents]
  );

  const updateNotificationPrefs = React.useCallback(
    (patch: Partial<NotificationPreferences>) => {
      writeJson(STORAGE_NOTIF_PREFS_V1, { ...notificationPrefs, ...patch });
    },
    [notificationPrefs]
  );

  const updateDashboardPrefs = React.useCallback(
    (patch: Partial<DashboardPreferences>) => {
      writeJson(STORAGE_DASH_PREFS_V1, { ...dashboardPrefs, ...patch });
    },
    [dashboardPrefs]
  );

  const resetDemoData = React.useCallback(() => {
    const keys = [
      STORAGE_LOCALE,
      STORAGE_SIDEBAR,
      STORAGE_BOOKMARKS,
      STORAGE_READ_UPDATES,
      STORAGE_BOOKMARKED_UPDATES,
      STORAGE_TRACKED_EXAMS,
      STORAGE_SAVED_RESOURCES,
      STORAGE_COMPLETED_TOPICS,
      STORAGE_RECENT_RESOURCES,
      STORAGE_APPLICATIONS_V1,
      STORAGE_NOTIFICATIONS_V1,
      STORAGE_PROFILE_V1,
      STORAGE_DOCUMENTS_V1,
      STORAGE_NOTIF_PREFS_V1,
      STORAGE_DASH_PREFS_V1,
    ];
    try {
      for (const key of keys) {
        window.localStorage.removeItem(key);
      }
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore storage errors
    }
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
      applications,
      updateApplicationStage,
      updateApplicationNotes,
      removeApplication,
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
      toggleNotificationRead,
      markAllNotificationsRead,
      profile,
      updateProfile,
      documents,
      updateDocumentItem,
      notificationPrefs,
      updateNotificationPrefs,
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
      bookmarkedIds,
      toggleBookmark,
      appliedIds,
      toggleApplied,
      applications,
      updateApplicationStage,
      updateApplicationNotes,
      removeApplication,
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
      toggleNotificationRead,
      markAllNotificationsRead,
      profile,
      updateProfile,
      documents,
      updateDocumentItem,
      notificationPrefs,
      updateNotificationPrefs,
      dashboardPrefs,
      updateDashboardPrefs,
      resetDemoData,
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
