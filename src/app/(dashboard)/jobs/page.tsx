import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { JobDiscoveryView } from "@/features/jobs/components/job-discovery-view";
import { getCurrentCandidateProfile, getOptionalSessionUser } from "@/lib/dal";
import { listFrontendRecruitments } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Discover Jobs",
  description:
    "Browse and filter Gujarat government recruitment notifications across GPSC, GSSSB, GPSSB, and state boards.",
};

async function JobsListLoader() {
  const user = await getOptionalSessionUser();
  const profile = user ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;
  const jobs = await listFrontendRecruitments(candidateInput);
  return <JobDiscoveryView initialJobs={jobs} />;
}

export default function JobsPage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <JobsListLoader />
    </React.Suspense>
  );
}
