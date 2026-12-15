import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import type { RawSearchParams } from "@/features/jobs/query";
import { SyllabusLibraryView } from "@/features/preparation/components/syllabus-library-view";
import {
  parseDirectorySearchParams,
  SYLLABUS_PAGE_SIZE,
} from "@/features/preparation/query";
import { getOptionalSessionUser } from "@/lib/dal";
import { listFrontendSyllabiPaginated } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Syllabus Library",
  description:
    "Stage-wise and subject-wise official syllabi for GPSC, GSSSB, GPSSB, and Gujarat state exams.",
};

async function SyllabusLoader({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const filters = parseDirectorySearchParams(sp);
  const [res, user] = await Promise.all([
    listFrontendSyllabiPaginated(filters, SYLLABUS_PAGE_SIZE),
    getOptionalSessionUser(),
  ]);

  return (
    <SyllabusLibraryView
      initialSyllabi={res.items}
      serverTotal={res.total}
      serverPage={res.page}
      serverPageSize={res.pageSize}
      serverTotalPages={res.totalPages}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function SyllabusLibraryPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <SyllabusLoader searchParams={searchParams} />
    </React.Suspense>
  );
}
