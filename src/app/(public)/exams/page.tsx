import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import type { RawSearchParams } from "@/features/jobs/query";
import { ExamsDirectoryView } from "@/features/preparation/components/exams-directory-view";
import {
  EXAMS_PAGE_SIZE,
  parseDirectorySearchParams,
} from "@/features/preparation/query";
import { getOptionalSessionUser } from "@/lib/dal";
import { listFrontendExamHubsPaginated } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Examinations",
  description:
    "Centralized Gujarat government exam hubs with eligibility, syllabus, papers, updates, and cut-offs.",
};

async function ExamsDirectoryLoader({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const filters = parseDirectorySearchParams(sp);
  const [res, user] = await Promise.all([
    listFrontendExamHubsPaginated(filters, EXAMS_PAGE_SIZE),
    getOptionalSessionUser(),
  ]);

  return (
    <ExamsDirectoryView
      initialHubs={res.items}
      serverTotal={res.total}
      serverPage={res.page}
      serverPageSize={res.pageSize}
      serverTotalPages={res.totalPages}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function ExamsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <ExamsDirectoryLoader searchParams={searchParams} />
    </React.Suspense>
  );
}
