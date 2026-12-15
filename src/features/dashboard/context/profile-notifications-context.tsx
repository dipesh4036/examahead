"use client";

import * as React from "react";
import { useWorkspaceError } from "@/features/dashboard/context/workspace-error-context";
import type {
  AspirantProfile,
  ChecklistDocumentItem,
  DocumentChecklistStatus,
  NotificationPreferences,
  WorkspaceNotification,
} from "@/features/workspace/types";

interface ProfileNotificationsContextValue {
  notifications: WorkspaceNotification[];
  toggleNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  profile: AspirantProfile;
  updateProfile: (next: AspirantProfile) => Promise<boolean>;
  documents: ChecklistDocumentItem[];
  updateDocumentItem: (
    id: string,
    patch: {
      status?: DocumentChecklistStatus;
      expiryDateIso?: string | null;
      note?: string;
    }
  ) => void;
  notificationPrefs: NotificationPreferences;
  updateNotificationPrefs: (patch: Partial<NotificationPreferences>) => void;
}

const ProfileNotificationsContext =
  React.createContext<ProfileNotificationsContextValue | null>(null);

export function ProfileNotificationsProvider({
  authenticated,
  initialProfile,
  initialDocuments,
  initialNotifications,
  initialNotificationPrefs,
  children,
}: {
  authenticated: boolean;
  initialProfile: AspirantProfile;
  initialDocuments: ChecklistDocumentItem[];
  initialNotifications: WorkspaceNotification[];
  initialNotificationPrefs: NotificationPreferences;
  children: React.ReactNode;
}) {
  const { setWorkspaceError } = useWorkspaceError();
  const [notifications, setNotifications] =
    React.useState<WorkspaceNotification[]>(initialNotifications);
  const [profile, setProfile] = React.useState<AspirantProfile>(initialProfile);
  const [documents, setDocuments] =
    React.useState<ChecklistDocumentItem[]>(initialDocuments);
  const [notificationPrefs, setNotificationPrefs] =
    React.useState<NotificationPreferences>(initialNotificationPrefs);

  React.useEffect(() => {
    queueMicrotask(() => {
      setNotifications(initialNotifications);
      setProfile(initialProfile);
      setDocuments(initialDocuments);
      setNotificationPrefs(initialNotificationPrefs);
    });
  }, [
    initialNotifications,
    initialProfile,
    initialDocuments,
    initialNotificationPrefs,
  ]);

  const toggleNotificationRead = React.useCallback(
    (id: string) => {
      if (!authenticated) return;
      const target = notifications.find((n) => n.id === id);
      if (!target) return;
      const nextUnread = !target.unread;
      const previous = notifications;
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, unread: nextUnread } : n))
      );
      void fetch("/api/workspace/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_read", id, unread: nextUnread }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Notification update failed");
        })
        .catch(() => {
          setWorkspaceError(
            "Unable to update notification. Restored previous state."
          );
          setNotifications(previous);
        });
    },
    [authenticated, notifications, setWorkspaceError]
  );

  const markAllNotificationsRead = React.useCallback(() => {
    if (!authenticated) return;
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
        setWorkspaceError(
          "Unable to mark notifications read. Restored previous state."
        );
        setNotifications(previous);
      });
  }, [authenticated, notifications, setWorkspaceError]);

  const updateProfile = React.useCallback(
    async (next: AspirantProfile): Promise<boolean> => {
      if (!authenticated) return false;
      if (!next.category || next.gujaratDomicile === null) {
        setWorkspaceError("Please select your reservation category and domicile status before saving.");
        return false;
      }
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

      try {
        const res = await fetch("/api/profile", {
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
        });
        if (!res.ok) throw new Error("Profile update failed");
        return true;
      } catch {
        setWorkspaceError("Unable to update profile. Restored previous state.");
        setProfile(previous);
        return false;
      }
    },
    [authenticated, profile, setWorkspaceError]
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
      if (!authenticated) return;
      const previous = documents;
      const target = documents.find((d) => d.id === id);
      if (!target) return;

      setDocuments((prev) =>
        prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
      );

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
      })
        .then((res) => {
          if (!res.ok) throw new Error("Document update failed");
        })
        .catch(() => {
          setWorkspaceError(
            "Unable to save document checklist. Restored previous state."
          );
          setDocuments(previous);
        });
    },
    [authenticated, documents, setWorkspaceError]
  );

  const updateNotificationPrefs = React.useCallback(
    (patch: Partial<NotificationPreferences>) => {
      if (!authenticated) return;
      const previous = notificationPrefs;
      setNotificationPrefs((prev) => ({ ...prev, ...patch }));
      void fetch("/api/workspace/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_prefs",
          prefs: patch,
        }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Notification prefs update failed");
        })
        .catch(() => {
          setWorkspaceError(
            "Unable to save notification preferences. Restored previous state."
          );
          setNotificationPrefs(previous);
        });
    },
    [authenticated, notificationPrefs, setWorkspaceError]
  );

  const value = React.useMemo<ProfileNotificationsContextValue>(
    () => ({
      notifications,
      toggleNotificationRead,
      markAllNotificationsRead,
      profile,
      updateProfile,
      documents,
      updateDocumentItem,
      notificationPrefs,
      updateNotificationPrefs,
    }),
    [
      notifications,
      toggleNotificationRead,
      markAllNotificationsRead,
      profile,
      updateProfile,
      documents,
      updateDocumentItem,
      notificationPrefs,
      updateNotificationPrefs,
    ]
  );

  return (
    <ProfileNotificationsContext.Provider value={value}>
      {children}
    </ProfileNotificationsContext.Provider>
  );
}

export function useProfileNotifications() {
  const ctx = React.useContext(ProfileNotificationsContext);
  if (!ctx) {
    throw new Error(
      "useProfileNotifications must be used within ProfileNotificationsProvider"
    );
  }
  return ctx;
}
