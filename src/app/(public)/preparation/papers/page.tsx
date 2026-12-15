import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import type { RawSearchParams } from "@/features/jobs/query";
import { PapersLibraryView } from "@/features/preparation/components/papers-library-view";
import {
  PAPERS_PAGE_SIZE,
  parsePapersSearchParams,
} from "@/features/preparation/query";
import { getOptionalSessionUser } from "@/lib/dal";
import { listFrontendQuestionPapersPaginated } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Previous Question Papers",
  description:
    "Searchable official question paper library and answer keys for Gujarat government examinations.",
};

async function PapersLoader({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const filters = parsePapersSearchParams(sp);
  const [res, user] = await Promise.all([
    listFrontendQuestionPapersPaginated(filters, PAPERS_PAGE_SIZE),
    getOptionalSessionUser(),
  ]);

  return (
    <PapersLibraryView
      initialPapers={res.items}
      serverTotal={res.total}
      serverPage={res.page}
      serverPageSize={res.pageSize}
      serverTotalPages={res.totalPages}
      availableYears={res.availableYears}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function PapersLibraryPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <PapersLoader searchParams={searchParams} />
    </React.Suspense>
  );
}
