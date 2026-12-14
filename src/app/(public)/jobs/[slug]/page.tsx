import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoadingState } from "@/components/shared/state-panels";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { JobDetailsView } from "@/features/jobs/components/job-details-view";
import { getCurrentCandidateProfile, getOptionalSessionUser } from "@/lib/dal";
import { getFrontendRecruitmentBySlug } from "@/server/repositories/recruitment-repository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const job = await getFrontendRecruitmentBySlug(slug);
  if (!job) {
    return { title: "Recruitment Not Found" };
  }
  return {
    title: `${job.title} (${job.authorityShort})`,
    description: job.description,
  };
}

async function JobDetailLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getOptionalSessionUser();
  const profile = user ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;
  const job = await getFrontendRecruitmentBySlug(slug, candidateInput);

  if (!job) {
    notFound();
  }

  return <JobDetailsView job={job} isAuthenticated={Boolean(user)} />;
}

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <JobDetailLoader params={params} />
    </React.Suspense>
  );
}
