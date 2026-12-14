"use client";

import * as React from "react";
import { useWorkspaceError } from "@/features/dashboard/context/workspace-error-context";
import type {
  ApplicationStage,
  PersonalApplication,
} from "@/features/workspace/types";

interface ApplicationsContextValue {
  applications: PersonalApplication[];
  appliedIds: string[];
  toggleApplied: (recruitmentId: string) => void;
  updateApplicationStage: (
    id: string,
    stage: ApplicationStage,
    note?: string
  ) => void;
  updateApplicationNotes: (id: string, notes: string) => void;
  removeApplication: (id: string) => void;
}

const ApplicationsContext =
  React.createContext<ApplicationsContextValue | null>(null);

export function ApplicationsProvider({
  authenticated,
  initialApplications,
  children,
}: {
  authenticated: boolean;
  initialApplications: PersonalApplication[];
  children: React.ReactNode;
}) {
  const { setWorkspaceError } = useWorkspaceError();
  const [applications, setApplications] =
    React.useState<PersonalApplication[]>(initialApplications);

  React.useEffect(() => {
    queueMicrotask(() => setApplications(initialApplications));
  }, [initialApplications]);

  const appliedIds = React.useMemo(
    () =>
      applications
        .filter((a) => a.stage !== "interested" && a.stage !== "withdrawn")
        .map((a) => a.recruitmentId),
    [applications]
  );

  const toggleApplied = React.useCallback(
    (recruitmentId: string) => {
      if (!authenticated) return;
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
          setWorkspaceError(
            "Unable to save application change. Restored previous state."
          );
          setApplications(previous);
        });
    },
    [applications, authenticated, setWorkspaceError]
  );

  const updateApplicationStage = React.useCallback(
    (id: string, stage: ApplicationStage, note?: string) => {
      if (!authenticated) return;
      const previous = applications;
      const todayIso = new Date().toISOString().slice(0, 10);
      const target = applications.find((a) => a.id === id);
      if (!target) return;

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

      void fetch("/api/workspace/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recruitmentId: target.recruitmentId,
          stage,
          notes: target.notes,
        }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Stage update failed");
        })
        .catch(() => {
          setWorkspaceError(
            "Unable to update application stage. Restored previous state."
          );
          setApplications(previous);
        });
    },
    [applications, authenticated, setWorkspaceError]
  );

  const updateApplicationNotes = React.useCallback(
    (id: string, notes: string) => {
      if (!authenticated) return;
      const previous = applications;
      const target = applications.find((a) => a.id === id);
      if (!target) return;

      setApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, notes } : a))
      );

      void fetch("/api/workspace/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recruitmentId: target.recruitmentId,
          stage: target.stage,
          notes,
        }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Notes update failed");
        })
        .catch(() => {
          setWorkspaceError(
            "Unable to save application notes. Restored previous state."
          );
          setApplications(previous);
        });
    },
    [applications, authenticated, setWorkspaceError]
  );

  const removeApplication = React.useCallback(
    (id: string) => {
      if (!authenticated) return;
      const previous = applications;
      setApplications((prev) => prev.filter((a) => a.id !== id));
      void fetch(`/api/workspace/applications?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      })
        .then((res) => {
          if (!res.ok) throw new Error("Delete failed");
        })
        .catch(() => {
          setWorkspaceError(
            "Unable to remove application. Restored previous state."
          );
          setApplications(previous);
        });
    },
    [applications, authenticated, setWorkspaceError]
  );

  const value = React.useMemo<ApplicationsContextValue>(
    () => ({
      applications,
      appliedIds,
      toggleApplied,
      updateApplicationStage,
      updateApplicationNotes,
      removeApplication,
    }),
    [
      applications,
      appliedIds,
      toggleApplied,
      updateApplicationStage,
      updateApplicationNotes,
      removeApplication,
    ]
  );

  return (
    <ApplicationsContext.Provider value={value}>
      {children}
    </ApplicationsContext.Provider>
  );
}

export function useApplications() {
  const ctx = React.useContext(ApplicationsContext);
  if (!ctx) {
    throw new Error("useApplications must be used within ApplicationsProvider");
  }
  return ctx;
}
