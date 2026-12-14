"use client";

import * as React from "react";
import { useWorkspaceError } from "@/features/dashboard/context/workspace-error-context";

interface PreparationContextValue {
  completedTopicIds: string[];
  toggleCompletedTopic: (id: string) => void;
  recentResourceIds: string[];
  recordRecentResource: (id: string) => void;
}

const PreparationContext =
  React.createContext<PreparationContextValue | null>(null);

export function PreparationWorkspaceProvider({
  authenticated,
  initialCompletedTopicIds,
  children,
}: {
  authenticated: boolean;
  initialCompletedTopicIds: string[];
  children: React.ReactNode;
}) {
  const { setWorkspaceError } = useWorkspaceError();
  const [completedTopicIds, setCompletedTopicIds] = React.useState<string[]>(
    initialCompletedTopicIds
  );
  const [recentResourceIds, setRecentResourceIds] = React.useState<string[]>(
    []
  );

  React.useEffect(() => {
    queueMicrotask(() => {
      setCompletedTopicIds(initialCompletedTopicIds);
      if (!authenticated) {
        setRecentResourceIds([]);
      }
    });
  }, [authenticated, initialCompletedTopicIds]);

  const toggleCompletedTopic = React.useCallback(
    (id: string) => {
      if (!authenticated) return;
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
          setWorkspaceError(
            "Unable to update topic progress. Restored previous state."
          );
          setCompletedTopicIds((prev) =>
            wasDone
              ? prev.includes(id)
                ? prev
                : [...prev, id]
              : prev.filter((item) => item !== id)
          );
        });
    },
    [authenticated, completedTopicIds, setWorkspaceError]
  );

  const recordRecentResource = React.useCallback((id: string) => {
    setRecentResourceIds((prev) =>
      [id, ...prev.filter((item) => item !== id)].slice(0, 6)
    );
  }, []);

  const value = React.useMemo<PreparationContextValue>(
    () => ({
      completedTopicIds,
      toggleCompletedTopic,
      recentResourceIds,
      recordRecentResource,
    }),
    [
      completedTopicIds,
      toggleCompletedTopic,
      recentResourceIds,
      recordRecentResource,
    ]
  );

  return (
    <PreparationContext.Provider value={value}>
      {children}
    </PreparationContext.Provider>
  );
}

export function usePreparationWorkspace() {
  const ctx = React.useContext(PreparationContext);
  if (!ctx) {
    throw new Error(
      "usePreparationWorkspace must be used within PreparationWorkspaceProvider"
    );
  }
  return ctx;
}
