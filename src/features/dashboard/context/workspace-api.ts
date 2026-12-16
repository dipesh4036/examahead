import type {
  ApplicationStage,
  AspirantProfile,
  ChecklistDocumentItem,
  DocumentChecklistStatus,
  NotificationPreferences,
  PersonalApplication,
  WorkspaceNotification,
} from "@/features/workspace/types";

export const EMPTY_PROFILE: AspirantProfile = {
  name: "",
  dob: "",
  gender: "prefer_not_to_say",
  category: "",
  gujaratDomicile: null,
  qualifications: [],
  certifications: "",
  workExperience: "",
  computerQualification: "",
  languages: "",
  preferredExams: "",
  preferredAuthorities: "",
  preferredJobClasses: "",
  preferredLocations: "",
};

export const EMPTY_NOTIFICATION_PREFS: NotificationPreferences = {
  appDeadlines: true,
  feeDeadlines: true,
  admitCards: true,
  results: true,
  corrigenda: true,
  examSchedules: true,
};

export interface HydratedWorkspacePayload {
  profile: AspirantProfile;
  applications: PersonalApplication[];
  bookmarkedIds: string[];
  bookmarkedUpdateIds: string[];
  savedResourceIds: string[];
  trackedExamIds: string[];
  notifications: WorkspaceNotification[];
  notificationPrefs: NotificationPreferences;
  completedTopicIds: string[];
  documents: ChecklistDocumentItem[];
}

export async function fetchAuthenticatedWorkspace(
  signal: AbortSignal,
): Promise<Partial<HydratedWorkspacePayload>> {
  const [
    profileSettled,
    appsSettled,
    bookmarksSettled,
    notifSettled,
    progressSettled,
    docsSettled,
  ] = await Promise.allSettled([
    fetch("/api/profile", { signal }),
    fetch("/api/workspace/applications", { signal }),
    fetch("/api/workspace/bookmarks", { signal }),
    fetch("/api/workspace/notifications", { signal }),
    fetch("/api/workspace/progress", { signal }),
    fetch("/api/workspace/documents", { signal }),
  ]);

  const profileRes =
    profileSettled.status === "fulfilled" ? profileSettled.value : null;
  const appsRes = appsSettled.status === "fulfilled" ? appsSettled.value : null;
  const bookmarksRes =
    bookmarksSettled.status === "fulfilled" ? bookmarksSettled.value : null;
  const notifRes =
    notifSettled.status === "fulfilled" ? notifSettled.value : null;
  const progressRes =
    progressSettled.status === "fulfilled" ? progressSettled.value : null;
  const docsRes = docsSettled.status === "fulfilled" ? docsSettled.value : null;

  const result: Partial<HydratedWorkspacePayload> = {};

  if (profileRes?.ok) {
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
      result.profile = {
        name: data.profile.fullName ?? "",
        dob: data.profile.dobIso ?? "",
        gender:
          (data.profile.gender as AspirantProfile["gender"]) ??
          "prefer_not_to_say",
        category:
          (data.profile.category as AspirantProfile["category"]) ?? "",
        gujaratDomicile: data.profile.domicileGujarat ?? null,
        qualifications: (data.profile.educations ?? []).map((e) => ({
          id: e.id,
          level: e.level,
          degree: e.degree,
          specialization: e.specialization ?? "",
          passingYear: e.passingYear ?? "",
        })),
        workExperience: data.profile.experienceSummary ?? "",
        computerQualification: data.profile.computerQualification ?? "",
        languages: Array.isArray(data.profile.languages)
          ? data.profile.languages.join(", ")
          : (data.profile.languages ?? ""),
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
      };
    }
  }

  if (appsRes?.ok) {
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
      result.applications = data.items.map((a) => ({
        id: a.id,
        recruitmentId: a.recruitmentId,
        recruitmentSlug: a.recruitment?.slug ?? a.recruitmentId,
        title: a.recruitment?.title ?? "Tracked Recruitment",
        titleGu: a.recruitment?.titleGu ?? a.recruitment?.title ?? "ભરતી",
        authorityShort: (["GPSC", "GSSSB", "GPSSB", "GHC", "GPRB"].includes(
          a.recruitment?.authority?.code ?? "",
        )
          ? a.recruitment!.authority!.code
          : "GSSSB") as PersonalApplication["authorityShort"],
        adNumber: a.recruitment?.adNumber ?? "",
        stage: a.stage,
        appliedDateIso: a.appliedDateIso ?? null,
        notes: a.notes ?? "",
        history: a.history ?? [],
      }));
    }
  }

  if (bookmarksRes?.ok) {
    const data = (await bookmarksRes.json()) as {
      jobIds?: string[];
      updateIds?: string[];
      resourceIds?: string[];
      trackedExamIds?: string[];
    };
    result.bookmarkedIds = data.jobIds ?? [];
    result.bookmarkedUpdateIds = data.updateIds ?? [];
    result.savedResourceIds = data.resourceIds ?? [];
    result.trackedExamIds = data.trackedExamIds ?? [];
  }

  if (notifRes?.ok) {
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
      preferences?: Partial<NotificationPreferences> | null;
    };
    if (Array.isArray(data.notifications)) {
      result.notifications = data.notifications.map((n) => ({
        id: n.id,
        category: n.category,
        title: n.title,
        titleGu: n.titleGu ?? n.title,
        timeAgo: new Date(n.createdAt).toLocaleDateString("en-IN"),
        unread: n.unread,
        recruitmentSlug: n.recruitmentSlug ?? undefined,
      }));
    }
    if (data.preferences) {
      result.notificationPrefs = {
        ...EMPTY_NOTIFICATION_PREFS,
        ...data.preferences,
      };
    }
  }

  if (progressRes?.ok) {
    const data = (await progressRes.json()) as {
      completedTopicIds?: string[];
    };
    result.completedTopicIds = data.completedTopicIds ?? [];
  }

  if (docsRes?.ok) {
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
      result.documents = data.items.map((d) => ({
        id: d.id,
        category: d.category,
        title: d.title,
        titleGu: d.title,
        status: d.status,
        expiryDateIso: d.expiryDateIso ?? null,
        note: d.note ?? "",
      }));
    }
  }

  return result;
}
