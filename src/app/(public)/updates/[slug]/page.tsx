import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoadingState } from "@/components/shared/state-panels";
import { UpdateDetailsView } from "@/features/updates/components/update-details-view";
import { getOptionalSessionUser } from "@/lib/dal";
import {
  getFrontendRecruitmentBySlug,
  getFrontendUpdateBySlug,
} from "@/server/repositories/recruitment-repository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getFrontendUpdateBySlug(slug);
  if (!item) return { title: "Update Not Found" };
  return {
    title: `${item.title} (${item.authorityShort})`,
    description: item.shortDescription,
  };
}

async function UpdateDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [item, user] = await Promise.all([
    getFrontendUpdateBySlug(slug),
    getOptionalSessionUser(),
  ]);

  if (!item) {
    notFound();
  }

  const relatedJob = item.recruitmentSlug
    ? await getFrontendRecruitmentBySlug(item.recruitmentSlug)
    : null;

  return (
    <UpdateDetailsView
      update={item}
      relatedJob={relatedJob}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function UpdateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <UpdateDetailLoader params={params} />
    </React.Suspense>
  );
}
