"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import type { EligibilityState } from "@/components/shared/status-badges";
import type {
  DashboardLocale,
  DepartmentCode,
} from "@/features/dashboard/types";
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
const PREFS_EVENT = "examahead:prefs-change";

const EMPTY_PROFILE: AspirantProfile = {
  name: "",
  dob: "",
  gender: "prefer_not_to_say",
  category: "General",
  gujaratDomicile: true,
  qualifications: [],
  certifications: "",
  workExperience: "",
  computerQualification: "",
  languages: "Gujarati, English",
  preferredExams: "",
  preferredAuthorities: "",
  preferredJobClasses: "",
  preferredLocations: "",
};

const EMPTY_NOTIFICATION_PREFS: NotificationPreferences = {
  appDeadlines: true,
  feeDeadlines: true,
  admitCards: true,
  results: true,
  corrigenda: true,
  examSchedules: true,
};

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

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const { status: sessionStatus } = useSession();
  // Harmless UI-only preferences in localStorage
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

  // Authenticated DB-backed workspace state (never persisted in localStorage)
  const [bookmarkedIds, setBookmarkedIds] = React.useState<string[]>([]);
  const [applications, setApplications] = React.useState<PersonalApplication[]>([]);
  const [readUpdateIds, setReadUpdateIds] = React.useState<string[]>([]);
  const [bookmarkedUpdateIds, setBookmarkedUpdateIds] = React.useState<string[]>([]);
  const [trackedExamIds, setTrackedExamIds] = React.useState<string[]>([]);
  const [savedResourceIds, setSavedResourceIds] = React.useState<string[]>([]);
  const [completedTopicIds, setCompletedTopicIds] = React.useState<string[]>([]);
  const [recentResourceIds, setRecentResourceIds] = React.useState<string[]>([]);
  const [notifications, setNotifications] = React.useState<WorkspaceNotification[]>([]);
  const [profile, setProfile] = React.useState<AspirantProfile>(EMPTY_PROFILE);
  const [documents, setDocuments] = React.useState<ChecklistDocumentItem[]>([]);
  const [notificationPrefs, setNotificationPrefs] =
    React.useState<NotificationPreferences>(EMPTY_NOTIFICATION_PREFS);
  const [dashboardPrefs, setDashboardPrefs] =
    React.useState<DashboardPreferences>(EMPTY_DASHBOARD_PREFS);

  const [activeNavId, setActiveNavId] = React.useState("overview");
  const [departmentFilter, setDepartmentFilter] = React.useState<DepartmentCode>("ALL");
  const [eligibilityFilter, setEligibilityFilter] = React.useState<EligibilityState | "ALL">("ALL");
  const [savedOnly, setSavedOnly] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [selectedJobId, setSelectedJobId] = React.useState<string | null>(null);

  const appliedIds = React.useMemo(
    () =>
      applications
        .filter((a) => a.stage !== "interested" && a.stage !== "withdrawn")
        .map((a) => a.recruitmentId),
    [applications]
  );

  const pendingBookmarksRef = React.useRef<Set<string>>(new Set());

  // Clear private state on logout / unauthenticated; hydrate when authenticated
  React.useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      queueMicrotask(() => {
        setBookmarkedIds([]);
        setApplications([]);
        setReadUpdateIds([]);
        setBookmarkedUpdateIds([]);
        setTrackedExamIds([]);
        setSavedResourceIds([]);
        setCompletedTopicIds([]);
        setRecentResourceIds([]);
        setNotifications([]);
        setProfile(EMPTY_PROFILE);
        setDocuments([]);
        setNotificationPrefs(EMPTY_NOTIFICATION_PREFS);
      });
      return;
    }
    if (sessionStatus !== "authenticated") return;
    const controller = new AbortController();
    let cancelled = false;
    async function hydrate() {
      try {
        const [
          profileRes,
          appsRes,
          bookmarksRes,
          notifRes,
          progressRes,
          docsRes,
        ] = await Promise.all([
          fetch("/api/profile", { signal: controller.signal }),
          fetch("/api/workspace/applications", { signal: controller.signal }),
          fetch("/api/workspace/bookmarks", { signal: controller.signal }),
          fetch("/api/workspace/notifications", { signal: controller.signal }),
          fetch("/api/workspace/progress", { signal: controller.signal }),
          fetch("/api/workspace/documents", { signal: controller.signal }),
        ]);

        if (cancelled) return;

        if (profileRes.ok) {
          const data = (await profileRes.json()) as {
            profile?: {
              fullName?: string | null;
              dobIso?: string | null;
              gender?: string | null;
              category?: string | null;
              domicileGujarat?: boolean;
              experienceSummary?: string | null;
              computerQualification?: string | null;
              languages?: string[];
              educations?: Array<{
                id: string;
                level: string;
                degree: string;
                specialization?: string | null;
                passingYear?: string | null;
              }>;
              certifications?: Array<{ name: string }>;
            };
            preferences?: {
              preferredAuthorities?: string[];
              examCategories?: string[];
              jobClasses?: string[];
              preferredLocations?: string[];
            };
          };
          if (data.profile) {
            setProfile({
              name: data.profile.fullName ?? "",
              dob: data.profile.dobIso ?? "",
              gender:
                (data.profile.gender as AspirantProfile["gender"]) ??
                "prefer_not_to_say",
              category:
                (data.profile.category as AspirantProfile["category"]) ??
                "General",
              gujaratDomicile: data.profile.domicileGujarat ?? true,
              qualifications: (data.profile.educations ?? []).map((e) => ({
                id: e.id,
                level: e.level,
                degree: e.degree,
                specialization: e.specialization ?? "",
                passingYear: e.passingYear ?? "",
              })),
              workExperience: data.profile.experienceSummary ?? "",
              computerQualification: data.profile.computerQualification ?? "",
              languages: (data.profile.languages ?? []).join(", "),
              certifications: (data.profile.certifications ?? [])
                .map((c) => c.name)
                .join(", "),
              preferredAuthorities: (
                data.preferences?.preferredAuthorities ?? []
              ).join(", "),
              preferredExams: (data.preferences?.examCategories ?? []).join(", "),
              preferredJobClasses: (data.preferences?.jobClasses ?? []).join(", "),
              preferredLocations: (
                data.preferences?.preferredLocations ?? []
              ).join(", "),
            });
          }
        }

        if (appsRes.ok) {
          const data = (await appsRes.json()) as {
            items?: Array<{
              id: string;
              recruitmentId: string;
              stage: ApplicationStage;
              appliedDateIso?: string | null;
              notes?: string | null;
              recruitment?: {
                slug: string;
                title: string;
                titleGu?: string | null;
                adNumber: string;
                authority?: { code: string } | null;
              } | null;
              history?: Array<{
                id: string;
                stage: ApplicationStage;
                dateIso: string;
                note: string;
              }>;
            }>;
          };
          if (Array.isArray(data.items)) {
            setApplications(
              data.items.map((a) => ({
                id: a.id,
                recruitmentId: a.recruitmentId,
                recruitmentSlug: a.recruitment?.slug ?? a.recruitmentId,
                title: a.recruitment?.title ?? "Tracked Recruitment",
                titleGu: a.recruitment?.titleGu ?? a.recruitment?.title ?? "ભરતી",
                authorityShort:
                  (["GPSC", "GSSSB", "GPSSB", "GHC", "GPRB"].includes(
                    a.recruitment?.authority?.code ?? ""
                  )
                    ? a.recruitment!.authority!.code
                    : "GSSSB") as PersonalApplication["authorityShort"],
                adNumber: a.recruitment?.adNumber ?? "",
                stage: a.stage,
                appliedDateIso: a.appliedDateIso ?? null,
                notes: a.notes ?? "",
                history: a.history ?? [],
              }))
            );
          }
        }

        if (bookmarksRes.ok) {
          const data = (await bookmarksRes.json()) as {
            jobIds?: string[];
            updateIds?: string[];
            resourceIds?: string[];
            trackedExamIds?: string[];
          };
          setBookmarkedIds(data.jobIds ?? []);
          setBookmarkedUpdateIds(data.updateIds ?? []);
          setSavedResourceIds(data.resourceIds ?? []);
          setTrackedExamIds(data.trackedExamIds ?? []);
        }

        if (notifRes.ok) {
          const data = (await notifRes.json()) as {
            notifications?: Array<{
              id: string;
              category: WorkspaceNotification["category"];
              title: string;
              titleGu?: string | null;
              recruitmentSlug?: string | null;
              unread: boolean;
              createdAt: string;
            }>;
            preferences?: {
              appDeadlines?: boolean;
              feeDeadlines?: boolean;
              admitCards?: boolean;
              results?: boolean;
              corrigenda?: boolean;
              examSchedules?: boolean;
            } | null;
          };
          if (Array.isArray(data.notifications)) {
            setNotifications(
              data.notifications.map((n) => ({
                id: n.id,
                category: n.category,
                title: n.title,
                titleGu: n.titleGu ?? n.title,
                timeAgo: new Date(n.createdAt).toLocaleDateString("en-IN"),
                unread: n.unread,
                recruitmentSlug: n.recruitmentSlug ?? undefined,
              }))
            );
          }
          if (data.preferences) {
            setNotificationPrefs((prev) => ({
              ...prev,
              appDeadlines: data.preferences?.appDeadlines ?? prev.appDeadlines,
              feeDeadlines: data.preferences?.feeDeadlines ?? prev.feeDeadlines,
              admitCards: data.preferences?.admitCards ?? prev.admitCards,
              results: data.preferences?.results ?? prev.results,
              corrigenda: data.preferences?.corrigenda ?? prev.corrigenda,
              examSchedules:
                data.preferences?.examSchedules ?? prev.examSchedules,
            }));
          }
        }

        if (progressRes.ok) {
          const data = (await progressRes.json()) as {
            completedTopicIds?: string[];
          };
          setCompletedTopicIds(data.completedTopicIds ?? []);
        }

        if (docsRes.ok) {
          const data = (await docsRes.json()) as {
            items?: Array<{
              id: string;
              category: ChecklistDocumentItem["category"];
              title: string;
              status: DocumentChecklistStatus;
              expiryDateIso?: string | null;
              note?: string | null;
            }>;
          };
          if (Array.isArray(data.items)) {
            setDocuments(
              data.items.map((d) => ({
                id: d.id,
                category: d.category,
                title: d.title,
                titleGu: d.title,
                status: d.status,
                expiryDateIso: d.expiryDateIso ?? null,
                note: d.note ?? "",
              }))
            );
          }
        }
      } catch {
        // Unauthenticated or network error — keep empty workspace state
      }
    }
    hydrate();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [sessionStatus]);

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
      if (sessionStatus !== "authenticated") return;
      const key = `job:${id}`;
      if (pendingBookmarksRef.current.has(key)) return;
      pendingBookmarksRef.current.add(key);

      const wasSaved = bookmarkedIds.includes(id);
      setBookmarkedIds((prev) =>
        wasSaved ? prev.filter((item) => item !== id) : [...prev, id]
      );

      void fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType: "job", resourceId: id }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Bookmark failed");
        })
        .catch(() => {
          setBookmarkedIds((prev) =>
            wasSaved
              ? prev.includes(id)
                ? prev
                : [...prev, id]
              : prev.filter((item) => item !== id)
          );
        })
        .finally(() => {
          pendingBookmarksRef.current.delete(key);
        });
    },
    [bookmarkedIds, sessionStatus]
  );

  const toggleApplied = React.useCallback(
    (recruitmentId: string) => {
      if (sessionStatus !== "authenticated") return;
      const previous = applications;
      const existing = applications.find(
        (a) => a.recruitmentId === recruitmentId
      );
      const nextStage: ApplicationStage =
        existing &&
        existing.stage !== "interested" &&
        existing.stage !== "withdrawn"
          ? "withdrawn"
          : "applied";
      const todayIso = new Date().toISOString().slice(0, 10);
      const tempId = `temp-${Date.now()}`;

      setApplications((prev) => {
        const found = prev.find((a) => a.recruitmentId === recruitmentId);
        if (found) {
          return prev.map((a) =>
            a.id === found.id
              ? {
                  ...a,
                  stage: nextStage,
                  appliedDateIso:
                    nextStage === "applied"
                      ? a.appliedDateIso ?? todayIso
                      : a.appliedDateIso,
                }
              : a
          );
        }
        return [
          ...prev,
          {
            id: tempId,
            recruitmentId,
            recruitmentSlug: recruitmentId,
            title: "Tracked Recruitment",
            titleGu: "ભરતી",
            authorityShort: "GSSSB",
            adNumber: "",
            stage: "applied",
            appliedDateIso: todayIso,
            notes: "",
            history: [
              {
                id: `h-${Date.now()}`,
                stage: "applied",
                dateIso: todayIso,
                note: "Marked as applied",
              },
            ],
          },
        ];
      });

      void fetch("/api/workspace/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recruitmentId,
          stage: nextStage,
          appliedDateIso: nextStage === "applied" ? todayIso : undefined,
        }),
      })
        .then(async (res) => {
          if (!res.ok) throw new Error("Application update failed");
          const json = (await res.json()) as {
            application?: { id: string };
          };
          if (json.application?.id) {
            setApplications((prev) =>
              prev.map((a) =>
                a.id === tempId ? { ...a, id: json.application!.id } : a
              )
            );
          }
        })
        .catch(() => {
          setApplications(previous);
        });
    },
    [applications, sessionStatus]
  );

  const updateApplicationStage = React.useCallback(
    (id: string, stage: ApplicationStage, note?: string) => {
      const todayIso = new Date().toISOString().slice(0, 10);
      const target = applications.find((a) => a.id === id);
      setApplications((prev) =>
        prev.map((a) =>
          a.id === id
            ? {
                ...a,
                stage,
                appliedDateIso:
                  stage === "applied"
                    ? a.appliedDateIso ?? todayIso
                    : a.appliedDateIso,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    stage,
                    dateIso: todayIso,
                    note: note ?? `Moved to ${stage.replace(/_/g, " ")}`,
                  },
                ],
              }
            : a
        )
      );
      if (target) {
        void fetch("/api/workspace/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recruitmentId: target.recruitmentId,
            stage,
            notes: target.notes,
          }),
        });
      }
    },
    [applications]
  );

  const updateApplicationNotes = React.useCallback(
    (id: string, notes: string) => {
      const target = applications.find((a) => a.id === id);
      setApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, notes } : a))
      );
      if (target) {
        void fetch("/api/workspace/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recruitmentId: target.recruitmentId,
            stage: target.stage,
            notes,
          }),
        });
      }
    },
    [applications]
  );

  const removeApplication = React.useCallback(
    (id: string) => {
      if (sessionStatus !== "authenticated") return;
      const previous = applications;
      setApplications((prev) => prev.filter((a) => a.id !== id));
      void fetch(`/api/workspace/applications?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      })
        .then((res) => {
          if (!res.ok) throw new Error("Delete failed");
        })
        .catch(() => {
          setApplications(previous);
        });
    },
    [applications, sessionStatus]
  );

  const markUpdateRead = React.useCallback((id: string) => {
    setReadUpdateIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const toggleUpdateRead = React.useCallback((id: string) => {
    setReadUpdateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const toggleUpdateBookmark = React.useCallback(
    (id: string) => {
      if (sessionStatus !== "authenticated") return;
      const key = `update:${id}`;
      if (pendingBookmarksRef.current.has(key)) return;
      pendingBookmarksRef.current.add(key);

      const wasSaved = bookmarkedUpdateIds.includes(id);
      setBookmarkedUpdateIds((prev) =>
        wasSaved ? prev.filter((item) => item !== id) : [...prev, id]
      );
      void fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType: "update", resourceId: id }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Update bookmark failed");
        })
        .catch(() => {
          setBookmarkedUpdateIds((prev) =>
            wasSaved
              ? prev.includes(id)
                ? prev
                : [...prev, id]
              : prev.filter((item) => item !== id)
          );
        })
        .finally(() => {
          pendingBookmarksRef.current.delete(key);
        });
    },
    [bookmarkedUpdateIds, sessionStatus]
  );

  const toggleTrackedExam = React.useCallback(
    (id: string) => {
      if (sessionStatus !== "authenticated") return;
      const key = `tracked:${id}`;
      if (pendingBookmarksRef.current.has(key)) return;
      pendingBookmarksRef.current.add(key);

      const wasTracked = trackedExamIds.includes(id);
      setTrackedExamIds((prev) =>
        wasTracked ? prev.filter((item) => item !== id) : [...prev, id]
      );
      void fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType: "tracked_exam", resourceId: id }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Track exam failed");
        })
        .catch(() => {
          setTrackedExamIds((prev) =>
            wasTracked
              ? prev.includes(id)
                ? prev
                : [...prev, id]
              : prev.filter((item) => item !== id)
          );
        })
        .finally(() => {
          pendingBookmarksRef.current.delete(key);
        });
    },
    [sessionStatus, trackedExamIds]
  );

  const toggleSavedResource = React.useCallback(
    (id: string) => {
      if (sessionStatus !== "authenticated") return;
      const key = `resource:${id}`;
      if (pendingBookmarksRef.current.has(key)) return;
      pendingBookmarksRef.current.add(key);

      const wasSaved = savedResourceIds.includes(id);
      setSavedResourceIds((prev) =>
        wasSaved ? prev.filter((item) => item !== id) : [...prev, id]
      );
      void fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType: "syllabus", resourceId: id }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Save resource failed");
        })
        .catch(() => {
          setSavedResourceIds((prev) =>
            wasSaved
              ? prev.includes(id)
                ? prev
                : [...prev, id]
              : prev.filter((item) => item !== id)
          );
        })
        .finally(() => {
          pendingBookmarksRef.current.delete(key);
        });
    },
    [savedResourceIds, sessionStatus]
  );

  const toggleCompletedTopic = React.useCallback(
    (id: string) => {
      if (sessionStatus !== "authenticated") return;
      const wasDone = completedTopicIds.includes(id);
      setCompletedTopicIds((prev) =>
        wasDone ? prev.filter((item) => item !== id) : [...prev, id]
      );
      void fetch("/api/workspace/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId: id }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Topic progress failed");
        })
        .catch(() => {
          setCompletedTopicIds((prev) =>
            wasDone
              ? prev.includes(id)
                ? prev
                : [...prev, id]
              : prev.filter((item) => item !== id)
          );
        });
    },
    [completedTopicIds, sessionStatus]
  );

  const recordRecentResource = React.useCallback((id: string) => {
    setRecentResourceIds((prev) =>
      [id, ...prev.filter((item) => item !== id)].slice(0, 6)
    );
  }, []);

  const toggleNotificationRead = React.useCallback(
    (id: string) => {
      if (sessionStatus !== "authenticated") return;
      const previous = notifications;
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, unread: !n.unread } : n))
      );
      void fetch("/api/workspace/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_read", id }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Notification update failed");
        })
        .catch(() => {
          setNotifications(previous);
        });
    },
    [notifications, sessionStatus]
  );

  const markAllNotificationsRead = React.useCallback(() => {
    if (sessionStatus !== "authenticated") return;
    const previous = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    void fetch("/api/workspace/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read" }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Mark all read failed");
      })
      .catch(() => {
        setNotifications(previous);
      });
  }, [notifications, sessionStatus]);

  const updateProfile = React.useCallback(
    (next: AspirantProfile) => {
      if (sessionStatus !== "authenticated") return;
      const previous = profile;
      setProfile(next);

      const workExperiences = next.workExperience.trim()
        ? [
            {
              role: next.workExperience.trim().slice(0, 120),
              organization: "",
              years: null,
              isCurrent: false,
            },
          ]
        : [];
      const certifications = next.certifications
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
        .map((name) => ({ name: name.slice(0, 120), issuer: "", year: "" }));

      void fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: next.name,
          dateOfBirth: next.dob,
          gender: next.gender,
          reservationCategory: next.category,
          gujaratDomicile: next.gujaratDomicile,
          computerQualification: next.computerQualification,
          languages: next.languages,
          educations: next.qualifications,
          workExperiences,
          certifications,
          preferredAuthorities: next.preferredAuthorities
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
          examCategories: next.preferredExams
            .split(",")
            .map((e) => e.trim())
            .filter(Boolean),
          jobClasses: next.preferredJobClasses
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean),
          preferredLocations: next.preferredLocations
            .split(",")
            .map((l) => l.trim())
            .filter(Boolean),
        }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Profile update failed");
        })
        .catch(() => {
          setProfile(previous);
        });
    },
    [profile, sessionStatus]
  );

  const updateDocumentItem = React.useCallback(
    (
      id: string,
      patch: {
        status?: DocumentChecklistStatus;
        expiryDateIso?: string | null;
        note?: string;
      }
    ) => {
      const target = documents.find((d) => d.id === id);
      setDocuments((prev) =>
        prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
      );
      if (target) {
        void fetch("/api/workspace/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: target.id,
            category: target.category,
            title: target.title,
            status: patch.status ?? target.status,
            expiryDateIso:
              patch.expiryDateIso !== undefined
                ? patch.expiryDateIso
                : target.expiryDateIso,
            note: patch.note !== undefined ? patch.note : target.note,
          }),
        });
      }
    },
    [documents]
  );

  const updateNotificationPrefs = React.useCallback(
    (patch: Partial<NotificationPreferences>) => {
      setNotificationPrefs((prev) => ({ ...prev, ...patch }));
      void fetch("/api/workspace/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_prefs",
          prefs: patch,
        }),
      });
    },
    []
  );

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
    throw new Error("useDashboard must be used within DashboardProvider");
  }
  return ctx;
}
