import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SyllabusDetailView } from "@/features/preparation/components/syllabus-detail-view";
import { MOCK_SYLLABI } from "@/features/preparation/data/mock-preparation";

export function generateStaticParams() {
  return MOCK_SYLLABI.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const syllabus = MOCK_SYLLABI.find((s) => s.slug === slug);
  if (!syllabus) return { title: "Syllabus Not Found" };
  return {
    title: `${syllabus.examTitle} — Syllabus`,
    description: `Stage-wise and subject-wise syllabus for ${syllabus.examTitle}.`,
  };
}

export default async function SyllabusDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const syllabus = MOCK_SYLLABI.find((s) => s.slug === slug);
  if (!syllabus) notFound();

  return <SyllabusDetailView syllabus={syllabus} />;
}
