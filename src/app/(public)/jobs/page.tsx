import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { JobDiscoveryView } from "@/features/jobs/components/job-discovery-view";
import {
  JOBS_PAGE_SIZE,
  parseJobSearchParams,
  type RawSearchParams,
} from "@/features/jobs/query";
import { getCurrentCandidateProfile, getOptionalSessionUser } from "@/lib/dal";
import { listFrontendRecruitmentsPaginated } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Discover Jobs",
  description:
    "Browse and filter Gujarat government recruitment notifications across GPSC, GSSSB, GPSSB, and state boards.",
};

async function JobsListLoader({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const filters = parseJobSearchParams(sp);
  const user = await getOptionalSessionUser();
  const profile = user ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;

  const res = await listFrontendRecruitmentsPaginated({
    candidateInput,
    userId: user?.id ?? null,
    filters,
    pageSize: JOBS_PAGE_SIZE,
  });

  return (
    <JobDiscoveryView
      initialJobs={res.items}
      serverTotal={res.total}
      serverPage={res.page}
      serverPageSize={res.pageSize}
      serverTotalPages={res.totalPages}
      requiresAuthForFilter={res.requiresAuthForFilter ?? null}
      truncatedEvaluation={Boolean(res.truncatedEvaluation)}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function JobsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <JobsListLoader searchParams={searchParams} />
    </React.Suspense>
  );
}
