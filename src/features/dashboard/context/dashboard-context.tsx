"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import {
  EMPTY_NOTIFICATION_PREFS,
  EMPTY_PROFILE,
  fetchAuthenticatedWorkspace,
  type HydratedWorkspacePayload,
} from "@/features/dashboard/context/workspace-api";
import {
  WorkspaceErrorProvider,
  useWorkspaceError,
} from "@/features/dashboard/context/workspace-error-context";
import {
  UiPreferencesProvider,
  useUiPreferences,
} from "@/features/dashboard/context/ui-preferences-context";
import {
  BookmarksProvider,
  useBookmarks,
} from "@/features/dashboard/context/bookmarks-context";
import {
  ApplicationsProvider,
  useApplications,
} from "@/features/dashboard/context/applications-context";
import {
  PreparationWorkspaceProvider,
  usePreparationWorkspace,
} from "@/features/dashboard/context/preparation-context";
import {
  ProfileNotificationsProvider,
  useProfileNotifications,
} from "@/features/dashboard/context/profile-notifications-context";

const EMPTY_HYDRATION: HydratedWorkspacePayload = {
  profile: EMPTY_PROFILE,
  applications: [],
  bookmarkedIds: [],
  bookmarkedUpdateIds: [],
  savedResourceIds: [],
  trackedExamIds: [],
  notifications: [],
  notificationPrefs: EMPTY_NOTIFICATION_PREFS,
  completedTopicIds: [],
  documents: [],
};

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const { status: sessionStatus, data: sessionData } = useSession();
  const sessionUserId = sessionData?.user?.id ?? null;
  const authenticated = sessionStatus === "authenticated" && Boolean(sessionUserId);
  const [hydrated, setHydrated] =
    React.useState<HydratedWorkspacePayload>(EMPTY_HYDRATION);

  React.useEffect(() => {
    if (sessionStatus === "unauthenticated" || !sessionUserId) {
      queueMicrotask(() => setHydrated(EMPTY_HYDRATION));
      return;
    }
    if (sessionStatus !== "authenticated") return;

    const controller = new AbortController();
    let cancelled = false;
    queueMicrotask(() => setHydrated(EMPTY_HYDRATION));

    async function hydrate() {
      try {
        const data = await fetchAuthenticatedWorkspace(controller.signal);
        if (cancelled) return;
        setHydrated({
          profile: data.profile ?? EMPTY_PROFILE,
          applications: data.applications ?? [],
          bookmarkedIds: data.bookmarkedIds ?? [],
          bookmarkedUpdateIds: data.bookmarkedUpdateIds ?? [],
          savedResourceIds: data.savedResourceIds ?? [],
          trackedExamIds: data.trackedExamIds ?? [],
          notifications: data.notifications ?? [],
          notificationPrefs: data.notificationPrefs ?? EMPTY_NOTIFICATION_PREFS,
          completedTopicIds: data.completedTopicIds ?? [],
          documents: data.documents ?? [],
        });
      } catch {
        // Unauthenticated, aborted, or network error — keep empty workspace state
      }
    }

    void hydrate();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [sessionStatus, sessionUserId]);

  return (
    <WorkspaceErrorProvider>
      <UiPreferencesProvider>
        <BookmarksProvider
          authenticated={authenticated}
          initialBookmarkedIds={hydrated.bookmarkedIds ?? []}
          initialBookmarkedUpdateIds={hydrated.bookmarkedUpdateIds ?? []}
          initialTrackedExamIds={hydrated.trackedExamIds ?? []}
          initialSavedResourceIds={hydrated.savedResourceIds ?? []}
        >
          <ApplicationsProvider
            authenticated={authenticated}
            initialApplications={hydrated.applications ?? []}
          >
            <PreparationWorkspaceProvider
              authenticated={authenticated}
              initialCompletedTopicIds={hydrated.completedTopicIds ?? []}
            >
              <ProfileNotificationsProvider
                authenticated={authenticated}
                initialProfile={hydrated.profile ?? EMPTY_PROFILE}
                initialDocuments={hydrated.documents ?? []}
                initialNotifications={hydrated.notifications ?? []}
                initialNotificationPrefs={
                  hydrated.notificationPrefs ?? EMPTY_NOTIFICATION_PREFS
                }
              >
                {children}
              </ProfileNotificationsProvider>
            </PreparationWorkspaceProvider>
          </ApplicationsProvider>
        </BookmarksProvider>
      </UiPreferencesProvider>
    </WorkspaceErrorProvider>
  );
}

/**
 * Unified facade hook combining focused workspace providers for backwards compatibility.
 */
export function useDashboard() {
  const error = useWorkspaceError();
  const ui = useUiPreferences();
  const bookmarks = useBookmarks();
  const applications = useApplications();
  const preparation = usePreparationWorkspace();
  const profileNotifications = useProfileNotifications();

  return React.useMemo(
    () => ({
      ...ui,
      ...bookmarks,
      ...applications,
      ...preparation,
      ...profileNotifications,
      workspaceError: error.workspaceError,
      clearWorkspaceError: error.clearWorkspaceError,
    }),
    [
      ui,
      bookmarks,
      applications,
      preparation,
      profileNotifications,
      error.workspaceError,
      error.clearWorkspaceError,
    ]
  );
}

export {
  useUiPreferences,
  useBookmarks,
  useApplications,
  usePreparationWorkspace,
  useProfileNotifications,
  useWorkspaceError,
};
