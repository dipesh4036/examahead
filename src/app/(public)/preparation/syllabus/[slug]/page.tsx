import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoadingState } from "@/components/shared/state-panels";
import { SyllabusDetailView } from "@/features/preparation/components/syllabus-detail-view";
import { getOptionalSessionUser } from "@/lib/dal";
import { getFrontendSyllabusBySlug } from "@/server/repositories/recruitment-repository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const syllabus = await getFrontendSyllabusBySlug(slug);
  if (!syllabus) return { title: "Syllabus Not Found" };
  return {
    title: `${syllabus.examTitle} — Syllabus`,
    description: `Stage-wise and subject-wise syllabus for ${syllabus.examTitle}.`,
  };
}

async function SyllabusDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [syllabus, user] = await Promise.all([
    getFrontendSyllabusBySlug(slug),
    getOptionalSessionUser(),
  ]);
  if (!syllabus) notFound();

  return (
    <SyllabusDetailView
      syllabus={syllabus}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function SyllabusDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <SyllabusDetailLoader params={params} />
    </React.Suspense>
  );
}
