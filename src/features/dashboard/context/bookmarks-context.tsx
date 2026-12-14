"use client";

import * as React from "react";
import { useWorkspaceError } from "@/features/dashboard/context/workspace-error-context";

interface BookmarksContextValue {
  bookmarkedIds: string[];
  toggleBookmark: (id: string) => void;
  readUpdateIds: string[];
  markUpdateRead: (id: string) => void;
  toggleUpdateRead: (id: string) => void;
  bookmarkedUpdateIds: string[];
  toggleUpdateBookmark: (id: string) => void;
  trackedExamIds: string[];
  toggleTrackedExam: (id: string) => void;
  savedResourceIds: string[];
  toggleSavedResource: (id: string) => void;
}

const BookmarksContext = React.createContext<BookmarksContextValue | null>(null);

export function BookmarksProvider({
  authenticated,
  initialBookmarkedIds,
  initialBookmarkedUpdateIds,
  initialTrackedExamIds,
  initialSavedResourceIds,
  children,
}: {
  authenticated: boolean;
  initialBookmarkedIds: string[];
  initialBookmarkedUpdateIds: string[];
  initialTrackedExamIds: string[];
  initialSavedResourceIds: string[];
  children: React.ReactNode;
}) {
  const { setWorkspaceError } = useWorkspaceError();
  const [bookmarkedIds, setBookmarkedIds] =
    React.useState<string[]>(initialBookmarkedIds);
  const [readUpdateIds, setReadUpdateIds] = React.useState<string[]>([]);
  const [bookmarkedUpdateIds, setBookmarkedUpdateIds] = React.useState<string[]>(
    initialBookmarkedUpdateIds
  );
  const [trackedExamIds, setTrackedExamIds] =
    React.useState<string[]>(initialTrackedExamIds);
  const [savedResourceIds, setSavedResourceIds] = React.useState<string[]>(
    initialSavedResourceIds
  );

  React.useEffect(() => {
    queueMicrotask(() => {
      setBookmarkedIds(initialBookmarkedIds);
      setBookmarkedUpdateIds(initialBookmarkedUpdateIds);
      setTrackedExamIds(initialTrackedExamIds);
      setSavedResourceIds(initialSavedResourceIds);
      if (!authenticated) {
        setReadUpdateIds([]);
      }
    });
  }, [
    authenticated,
    initialBookmarkedIds,
    initialBookmarkedUpdateIds,
    initialTrackedExamIds,
    initialSavedResourceIds,
  ]);

  const pendingRef = React.useRef<Set<string>>(new Set());

  const toggleResource = React.useCallback(
    (
      resourceType: "job" | "update" | "tracked_exam" | "syllabus",
      id: string,
      currentList: string[],
      setter: React.Dispatch<React.SetStateAction<string[]>>,
      errorLabel: string
    ) => {
      if (!authenticated) return;
      const key = `${resourceType}:${id}`;
      if (pendingRef.current.has(key)) return;
      pendingRef.current.add(key);

      const wasSaved = currentList.includes(id);
      setter((prev) =>
        wasSaved ? prev.filter((item) => item !== id) : [...prev, id]
      );

      void fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType, resourceId: id }),
      })
        .then((res) => {
          if (!res.ok) throw new Error(errorLabel);
        })
        .catch(() => {
          setWorkspaceError(`Unable to update ${errorLabel}. Restored previous state.`);
          setter((prev) =>
            wasSaved
              ? prev.includes(id)
                ? prev
                : [...prev, id]
              : prev.filter((item) => item !== id)
          );
        })
        .finally(() => {
          pendingRef.current.delete(key);
        });
    },
    [authenticated, setWorkspaceError]
  );

  const toggleBookmark = React.useCallback(
    (id: string) =>
      toggleResource("job", id, bookmarkedIds, setBookmarkedIds, "bookmark"),
    [bookmarkedIds, toggleResource]
  );

  const toggleUpdateBookmark = React.useCallback(
    (id: string) =>
      toggleResource(
        "update",
        id,
        bookmarkedUpdateIds,
        setBookmarkedUpdateIds,
        "update bookmark"
      ),
    [bookmarkedUpdateIds, toggleResource]
  );

  const toggleTrackedExam = React.useCallback(
    (id: string) =>
      toggleResource(
        "tracked_exam",
        id,
        trackedExamIds,
        setTrackedExamIds,
        "tracked exam"
      ),
    [trackedExamIds, toggleResource]
  );

  const toggleSavedResource = React.useCallback(
    (id: string) =>
      toggleResource(
        "syllabus",
        id,
        savedResourceIds,
        setSavedResourceIds,
        "saved resource"
      ),
    [savedResourceIds, toggleResource]
  );

  const markUpdateRead = React.useCallback((id: string) => {
    setReadUpdateIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const toggleUpdateRead = React.useCallback((id: string) => {
    setReadUpdateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const value = React.useMemo<BookmarksContextValue>(
    () => ({
      bookmarkedIds,
      toggleBookmark,
      readUpdateIds,
      markUpdateRead,
      toggleUpdateRead,
      bookmarkedUpdateIds,
      toggleUpdateBookmark,
      trackedExamIds,
      toggleTrackedExam,
      savedResourceIds,
      toggleSavedResource,
    }),
    [
      bookmarkedIds,
      toggleBookmark,
      readUpdateIds,
      markUpdateRead,
      toggleUpdateRead,
      bookmarkedUpdateIds,
      toggleUpdateBookmark,
      trackedExamIds,
      toggleTrackedExam,
      savedResourceIds,
      toggleSavedResource,
    ]
  );

  return (
    <BookmarksContext.Provider value={value}>
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  const ctx = React.useContext(BookmarksContext);
  if (!ctx) {
    throw new Error("useBookmarks must be used within BookmarksProvider");
  }
  return ctx;
}
