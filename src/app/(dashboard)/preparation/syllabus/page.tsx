import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { SyllabusLibraryView } from "@/features/preparation/components/syllabus-library-view";
import { listFrontendSyllabi } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Syllabus Library",
  description:
    "Stage-wise and subject-wise official syllabi for GPSC, GSSSB, GPSSB, and Gujarat state exams.",
};

async function SyllabusLoader() {
  const syllabi = await listFrontendSyllabi();
  return <SyllabusLibraryView initialSyllabi={syllabi} />;
}

export default function SyllabusLibraryPage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <SyllabusLoader />
    </React.Suspense>
  );
}
