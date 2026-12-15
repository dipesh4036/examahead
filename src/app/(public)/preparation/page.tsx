import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { PreparationOverviewView } from "@/features/preparation/components/preparation-overview-view";
import { getOptionalSessionUser } from "@/lib/dal";
import {
  listFrontendExamHubsPaginated,
  listFrontendQuestionPapersPaginated,
  listFrontendSyllabiPaginated,
} from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Preparation Hub",
  description:
    "Gujarat government exam preparation hub with exam hubs, syllabus, and previous question papers.",
};

async function PreparationLoader() {
  const user = await getOptionalSessionUser();
  const [hubsRes, syllabiRes, papersRes] = await Promise.all([
    listFrontendExamHubsPaginated({}, 8),
    listFrontendSyllabiPaginated({}, 12),
    listFrontendQuestionPapersPaginated({}, 12),
  ]);
  return (
    <PreparationOverviewView
      initialHubs={hubsRes.items}
      initialSyllabi={syllabiRes.items}
      initialPapers={papersRes.items}
      isAuthenticated={Boolean(user)}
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
