import * as React from "react";
import { ServerApplicationShell } from "@/components/layout/server-application-shell";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { RecruitmentsDashboard } from "@/features/dashboard/components/recruitments-dashboard";
import { getCurrentCandidateProfile, getOptionalSessionUser } from "@/lib/dal";
import {
  queryDashboardRecruitments,
  type DashboardFeedTab,
} from "@/server/repositories/dashboard-repository";
import { getFrontendRecruitmentBySlug } from "@/server/repositories/recruitment-repository";

async function HomeDashboardContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getOptionalSessionUser();
  const sp = await searchParams;
  const rawTab = typeof sp.tab === "string" ? sp.tab : "latest";
  const tab: DashboardFeedTab =
    rawTab === "closing_soon" || rawTab === "saved" ? rawTab : "latest";
  const q = typeof sp.q === "string" ? sp.q : "";
  const authority = typeof sp.authority === "string" ? sp.authority : "ALL";
  const requestedJob = typeof sp.job === "string" ? sp.job : null;

  const initialData = await queryDashboardRecruitments({
    tab,
    q,
    authority,
    offset: 0,
    limit: 20,
    userId: user?.id ?? null,
  });

  const initialSelectedSlug =
    requestedJob && initialData.items.some((i) => i.slug === requestedJob)
      ? requestedJob
      : requestedJob ?? initialData.items[0]?.slug ?? null;

  const profile = user?.id ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;
  const initialDetail = initialSelectedSlug
    ? await getFrontendRecruitmentBySlug(initialSelectedSlug, candidateInput)
    : null;

  return (
    <RecruitmentsDashboard
      initialData={initialData}
      initialSelectedSlug={initialSelectedSlug}
      initialDetail={initialDetail}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <ServerApplicationShell>
      <React.Suspense
        fallback={
          <main className="flex flex-col gap-4">
            <h1 className="type-page-heading text-foreground">Recruitments</h1>
            <div className="h-64 w-full rounded-lg border border-border bg-card" />
          </main>
        }
      >
        <HomeDashboardContent searchParams={searchParams} />
      </React.Suspense>
    </ServerApplicationShell>
  );
}
