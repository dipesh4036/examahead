import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JobDetailsView } from "@/features/jobs/components/job-details-view";
import { MOCK_RECRUITMENTS } from "@/features/jobs/data/mock-jobs";

export function generateStaticParams() {
  return MOCK_RECRUITMENTS.map((job) => ({ slug: job.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const job = MOCK_RECRUITMENTS.find((item) => item.slug === slug);
  if (!job) {
    return { title: "Recruitment Not Found" };
  }
  return {
    title: `${job.title} (${job.authorityShort})`,
    description: job.description,
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const job = MOCK_RECRUITMENTS.find((item) => item.slug === slug);

  if (!job) {
    notFound();
  }

  return <JobDetailsView job={job} />;
}
