import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { SavedResourcesView } from "@/features/workspace/components/saved-resources-view";
import { getOptionalSessionUser } from "@/lib/dal";
import { listUserSavedResources } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Saved Resources",
  description: "Saved jobs, tracked exams, updates, syllabi, and previous question papers.",
};

async function SavedLoader() {
  const user = await getOptionalSessionUser();
  const { jobs, examHubs, updates, syllabi, papers } = user
    ? await listUserSavedResources(user.id)
    : { jobs: [], examHubs: [], updates: [], syllabi: [], papers: [] };
  return (
    <SavedResourcesView
      jobs={jobs}
      examHubs={examHubs}
      updates={updates}
      syllabi={syllabi}
      papers={papers}
    />
  );
}

export default function SavedResourcesPage() {
  return (
    <ProtectedGate callbackPath="/me/saved">
      <React.Suspense fallback={<LoadingState />}>
        <SavedLoader />
      </React.Suspense>
    </ProtectedGate>
  );
}
