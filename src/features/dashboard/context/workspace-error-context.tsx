"use client";

import * as React from "react";

interface WorkspaceErrorContextValue {
  workspaceError: string | null;
  setWorkspaceError: (msg: string | null) => void;
  clearWorkspaceError: () => void;
}

const WorkspaceErrorContext =
  React.createContext<WorkspaceErrorContextValue | null>(null);

export function WorkspaceErrorProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [workspaceError, setWorkspaceError] = React.useState<string | null>(
    null
  );
  const clearWorkspaceError = React.useCallback(
    () => setWorkspaceError(null),
    []
  );

  const value = React.useMemo(
    () => ({ workspaceError, setWorkspaceError, clearWorkspaceError }),
    [workspaceError, clearWorkspaceError]
  );

  return (
    <WorkspaceErrorContext.Provider value={value}>
      {workspaceError ? (
        <div
          role="alert"
          className="fixed right-4 bottom-20 z-50 flex max-w-sm items-center justify-between gap-3 rounded-md border border-danger-foreground/30 bg-danger px-3.5 py-2.5 text-xs font-medium text-danger-foreground shadow-sm md:bottom-4"
        >
          <span>{workspaceError}</span>
          <button
            type="button"
            onClick={clearWorkspaceError}
            className="shrink-0 underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}
      {children}
    </WorkspaceErrorContext.Provider>
  );
}

export function useWorkspaceError() {
  const ctx = React.useContext(WorkspaceErrorContext);
  if (!ctx) {
    throw new Error(
      "useWorkspaceError must be used within WorkspaceErrorProvider"
    );
  }
  return ctx;
}
