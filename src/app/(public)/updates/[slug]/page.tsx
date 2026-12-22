import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UpdateDetailClient } from "@/features/updates/components/update-detail-client";
import { requireAuthenticatedUser } from "@/lib/dal";
import { getFrontendUpdateBySlug } from "@/server/repositories/recruitment-repository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  await requireAuthenticatedUser(`/updates/${slug}`);
  const update = await getFrontendUpdateBySlug(slug);
  if (!update) {
    return { title: "Update Not Found — ExamAhead" };
  }
  return {
    title: `${update.title} — ExamAhead`,
    description: `${update.authorityShort} · ${update.typeLabel}`,
  };
}

async function UpdateDetailsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await requireAuthenticatedUser(`/updates/${slug}`);
  const update = await getFrontendUpdateBySlug(slug);
  if (!update) {
    notFound();
  }
  return <UpdateDetailClient update={update} />;
}

export default function UpdateDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="w-full">
      <React.Suspense
        fallback={
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            <div className="h-11 w-36 rounded-md bg-muted" />
            <div className="h-72 w-full rounded-lg border border-border bg-card" />
          </div>
        }
      >
        <UpdateDetailsContent params={params} />
      </React.Suspense>
    </main>
  );
}
