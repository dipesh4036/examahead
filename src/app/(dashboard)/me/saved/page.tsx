import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { SavedResourcesView } from "@/features/workspace/components/saved-resources-view";
import {
  listFrontendExamHubs,
  listFrontendQuestionPapers,
  listFrontendRecruitments,
  listFrontendSyllabi,
  listFrontendUpdates,
} from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Saved Resources",
  description: "Saved jobs, tracked exams, updates, syllabi, and previous question papers.",
};

async function SavedLoader() {
  const [jobs, examHubs, updates, syllabi, papers] = await Promise.all([
    listFrontendRecruitments(),
    listFrontendExamHubs(),
    listFrontendUpdates(),
    listFrontendSyllabi(),
    listFrontendQuestionPapers(),
  ]);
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
