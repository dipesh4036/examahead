import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { PreparationOverviewView } from "@/features/preparation/components/preparation-overview-view";
import {
  listFrontendExamHubs,
  listFrontendQuestionPapers,
  listFrontendSyllabi,
} from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Preparation Hub",
  description:
    "Personalized Gujarat government exam preparation hub with followed exams, syllabus, and previous question papers.",
};

async function PreparationLoader() {
  const [hubs, syllabi, papers] = await Promise.all([
    listFrontendExamHubs(),
    listFrontendSyllabi(),
    listFrontendQuestionPapers(),
  ]);
  return (
    <PreparationOverviewView
      initialHubs={hubs}
      initialSyllabi={syllabi}
      initialPapers={papers}
    />
  );
}

export default function PreparationPage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <PreparationLoader />
    </React.Suspense>
  );
}
