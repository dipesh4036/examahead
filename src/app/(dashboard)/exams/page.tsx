import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { ExamsDirectoryView } from "@/features/preparation/components/exams-directory-view";
import { listFrontendExamHubs } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Examinations",
  description:
    "Centralized Gujarat government exam hubs with eligibility, syllabus, papers, updates, and cut-offs.",
};

async function ExamsDirectoryLoader() {
  const hubs = await listFrontendExamHubs();
  return <ExamsDirectoryView initialHubs={hubs} />;
}

export default function ExamsPage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <ExamsDirectoryLoader />
    </React.Suspense>
  );
}
