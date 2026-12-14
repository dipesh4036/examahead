import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { JobDiscoveryView } from "@/features/jobs/components/job-discovery-view";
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
  searchParams: Promise<{ q?: string; authority?: string; auth?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const user = await getOptionalSessionUser();
  const profile = user ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;

  const authorityFilter = sp.authority ?? sp.auth;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const res = await listFrontendRecruitmentsPaginated({
    candidateInput,
    authorityCode:
      authorityFilter && authorityFilter !== "all" ? authorityFilter : undefined,
    search: sp.q?.trim() || undefined,
    page,
    pageSize: 50,
  });

  return <JobDiscoveryView initialJobs={res.items} serverTotal={res.total} />;
}

export default function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; authority?: string; auth?: string; page?: string }>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <JobsListLoader searchParams={searchParams} />
    </React.Suspense>
  );
}
