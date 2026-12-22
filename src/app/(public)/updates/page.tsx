import * as React from "react";
import type { Metadata } from "next";
import { UpdatesFeedClient } from "@/features/updates/components/updates-feed-client";
import { requireAuthenticatedUser } from "@/lib/dal";
import { listFrontendUpdatesPaginated } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Latest Updates — ExamAhead",
  description:
    "Chronological Gujarat government exam updates: call letters, results, answer keys, exam dates, and official corrections.",
};

async function UpdatesContent({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; authority?: string }>;
}) {
  await requireAuthenticatedUser("/updates");
  const sp = await searchParams;
  const result = await listFrontendUpdatesPaginated({
    pageSize: 100,
    filters: { sort: "latest" },
  });

  return (
    <UpdatesFeedClient
      initialItems={result.items}
      initialCategory={sp.category ?? "all"}
      initialQuery={sp.q ?? ""}
      initialAuthority={sp.authority ?? "all"}
    />
  );
}

export default function UpdatesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; authority?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-4xl">
      <React.Suspense
        fallback={
          <div className="flex flex-col gap-4">
            <div className="h-9 w-56 rounded-md bg-muted" />
            <div className="h-11 w-full rounded-md bg-muted" />
            <div className="h-64 w-full rounded-lg border border-border bg-card" />
          </div>
        }
      >
        <UpdatesContent searchParams={searchParams} />
      </React.Suspense>
    </main>
  );
}
