import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoadingState } from "@/components/shared/state-panels";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { ExamHubView } from "@/features/preparation/components/exam-hub-view";
import { getCurrentCandidateProfile, getOptionalSessionUser } from "@/lib/dal";
import {
  getFrontendExamHubBySlug,
  getFrontendRecruitmentBySlug,
  getFrontendSyllabusBySlug,
  listFrontendQuestionPapersPaginated,
  listFrontendUpdatesPaginated,
} from "@/server/repositories/recruitment-repository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const hub = await getFrontendExamHubBySlug(slug);
  if (!hub) return { title: "Exam Not Found" };
  return {
    title: `${hub.title} — Exam Hub`,
    description: hub.overview,
  };
}

async function ExamHubLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [hub, user] = await Promise.all([
    getFrontendExamHubBySlug(slug),
    getOptionalSessionUser(),
  ]);
  if (!hub) notFound();

  const profile = user ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;

  const [recruitment, syllabus, papersRes, updatesRes] = await Promise.all([
    hub.recruitmentSlug
      ? getFrontendRecruitmentBySlug(hub.recruitmentSlug, candidateInput)
      : Promise.resolve(null),
    hub.syllabusSlug
      ? getFrontendSyllabusBySlug(hub.syllabusSlug)
      : Promise.resolve(null),
    hub.recruitmentId
      ? listFrontendQuestionPapersPaginated({ q: hub.title }, 100)
      : Promise.resolve({ items: [] }),
    hub.recruitmentId
      ? listFrontendUpdatesPaginated({ pageSize: 100 })
      : Promise.resolve({ items: [] }),
  ]);

  const papers = hub.recruitmentId
    ? papersRes.items.filter((p) => p.recruitmentId === hub.recruitmentId)
    : [];
  const updates = hub.recruitmentId
    ? updatesRes.items.filter((u) => u.recruitmentId === hub.recruitmentId)
    : [];

  return (
    <ExamHubView
      hub={hub}
      recruitment={recruitment}
      syllabus={syllabus}
      papers={papers}
      updates={updates}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function ExamHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <ExamHubLoader params={params} />
    </React.Suspense>
  );
}
