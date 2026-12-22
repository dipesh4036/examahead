import * as React from "react";
import type { Metadata } from "next";
import type { DashboardFeedTab } from "@/features/dashboard/types";
import { JobsDirectoryClient } from "@/features/jobs/components/jobs-directory-client";
import { requireAuthenticatedUser } from "@/lib/dal";
import { queryDashboardRecruitments } from "@/server/repositories/dashboard-repository";

export const metadata: Metadata = {
  title: "Jobs",
  description: "Gujarat government recruitment listings.",
};

async function JobsDirectoryContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireAuthenticatedUser("/jobs");
  const sp = await searchParams;
  const rawTab = typeof sp.tab === "string" ? sp.tab : "latest";
  const tab: DashboardFeedTab =
    rawTab === "closing_soon" || rawTab === "saved" ? rawTab : "latest";
  const q = typeof sp.q === "string" ? sp.q : "";
  const authority = typeof sp.authority === "string" ? sp.authority : "ALL";
  const qualification = typeof sp.qualification === "string" ? sp.qualification : "ALL";
  const statusFilter =
    sp.statusFilter === "all" || sp.statusFilter === "closed" ? sp.statusFilter : "open";
  const sort =
    sp.sort === "closing_soon" || sp.sort === "vacancies" ? sp.sort : "newest";

  const initialData = await queryDashboardRecruitments({
    tab,
    q,
    authority,
    qualification,
    statusFilter,
    sort,
    offset: 0,
    limit: 20,
    userId: user?.id ?? null,
  });

  return (
    <JobsDirectoryClient
      initialData={initialData}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <React.Suspense
      fallback={
        <main className="flex flex-col gap-4">
          <h1 className="type-page-heading text-foreground">Jobs</h1>
          <div className="h-64 w-full rounded-lg border border-border bg-card" />
        </main>
      }
    >
      <JobsDirectoryContent searchParams={searchParams} />
    </React.Suspense>
  );
}
