import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { PapersLibraryView } from "@/features/preparation/components/papers-library-view";
import { listFrontendQuestionPapers } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Previous Question Papers",
  description:
    "Searchable official question paper library and answer keys for Gujarat government examinations.",
};

async function PapersLoader() {
  const papers = await listFrontendQuestionPapers();
  return <PapersLibraryView initialPapers={papers} />;
}

export default function PapersLibraryPage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <PapersLoader />
    </React.Suspense>
  );
}
