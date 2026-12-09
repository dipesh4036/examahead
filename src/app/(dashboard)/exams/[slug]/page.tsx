import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoadingState } from "@/components/shared/state-panels";
import { ExamHubView } from "@/features/preparation/components/exam-hub-view";
import {
  getFrontendExamHubBySlug,
  getFrontendRecruitmentBySlug,
  getFrontendSyllabusBySlug,
  listFrontendQuestionPapers,
  listFrontendUpdates,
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
  const hub = await getFrontendExamHubBySlug(slug);
  if (!hub) notFound();

  const [recruitment, syllabus, allPapers, allUpdates] = await Promise.all([
    hub.recruitmentSlug
      ? getFrontendRecruitmentBySlug(hub.recruitmentSlug)
      : Promise.resolve(null),
    hub.syllabusSlug
      ? getFrontendSyllabusBySlug(hub.syllabusSlug)
      : Promise.resolve(null),
    listFrontendQuestionPapers(),
    listFrontendUpdates(),
  ]);

  const papers = allPapers.filter((p) => p.recruitmentId === hub.recruitmentId);
  const updates = allUpdates.filter((u) => u.recruitmentId === hub.recruitmentId);

  return (
    <ExamHubView
      hub={hub}
      recruitment={recruitment}
      syllabus={syllabus}
      papers={papers}
      updates={updates}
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
