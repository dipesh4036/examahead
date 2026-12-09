import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExamHubView } from "@/features/preparation/components/exam-hub-view";
import { MOCK_EXAM_HUBS } from "@/features/preparation/data/mock-preparation";

export function generateStaticParams() {
  return MOCK_EXAM_HUBS.map((hub) => ({ slug: hub.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const hub = MOCK_EXAM_HUBS.find((h) => h.slug === slug);
  if (!hub) return { title: "Exam Not Found" };
  return {
    title: `${hub.title} — Exam Hub`,
    description: hub.overview,
  };
}

export default async function ExamHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hub = MOCK_EXAM_HUBS.find((h) => h.slug === slug);
  if (!hub) notFound();

  return <ExamHubView hub={hub} />;
}
