import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { JobDetailPageClient } from "@/features/jobs/components/job-detail-page-client";
import { getCurrentCandidateProfile, requireAuthenticatedUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getFrontendRecruitmentBySlug } from "@/server/repositories/recruitment-repository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const recruitment = await getFrontendRecruitmentBySlug(slug);
  if (!recruitment) {
    return { title: "Recruitment Not Found" };
  }
  return {
    title: recruitment.title,
    description: `${recruitment.authorityShort} · ${recruitment.adNumber}`,
  };
}

async function JobDetailsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await requireAuthenticatedUser(`/jobs/${slug}`);
  const profile = user?.id ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;

  const recruitment = await getFrontendRecruitmentBySlug(slug, candidateInput);
  if (!recruitment) {
    notFound();
  }

  let initialSaved = false;
  if (user?.id && isDatabaseConfigured()) {
    const saved = await prisma.savedResource.findUnique({
      where: {
        userId_resourceType_resourceId: {
          userId: user.id,
          resourceType: "job",
          resourceId: recruitment.id,
        },
      },
      select: { id: true },
    });
    initialSaved = Boolean(saved);
  }

  return (
    <JobDetailPageClient
      recruitment={recruitment}
      initialSaved={initialSaved}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function JobDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <React.Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <div className="h-11 w-44 rounded-md bg-muted" />
          <div className="h-80 w-full rounded-lg border border-border bg-card" />
        </main>
      }
    >
      <JobDetailsContent params={params} />
    </React.Suspense>
  );
}
