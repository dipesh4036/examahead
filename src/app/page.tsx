import * as React from "react";
import { ServerApplicationShell } from "@/components/layout/server-application-shell";
import { HomeOverviewDashboard } from "@/features/dashboard/components/home-overview-dashboard";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { getCurrentCandidateProfile, getOptionalSessionUser } from "@/lib/dal";
import {
  getDashboardHomeFeeds,
  queryDashboardRecruitments,
} from "@/server/repositories/dashboard-repository";
import { getFrontendRecruitmentBySlug } from "@/server/repositories/recruitment-repository";

async function HomeDashboardContent() {
  const user = await getOptionalSessionUser();
  const [latestRes, closingRes, feeds] = await Promise.all([
    queryDashboardRecruitments({
      tab: "latest",
      offset: 0,
      limit: 6,
      userId: user?.id ?? null,
    }),
    queryDashboardRecruitments({
      tab: "closing_soon",
      offset: 0,
      limit: 5,
      userId: user?.id ?? null,
    }),
    getDashboardHomeFeeds(),
  ]);

  const initialSelectedSlug =
    latestRes.items[0]?.slug ?? closingRes.items[0]?.slug ?? null;
  const profile = user?.id ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;
  const initialDetail = initialSelectedSlug
    ? await getFrontendRecruitmentBySlug(initialSelectedSlug, candidateInput)
    : null;

  return (
    <HomeOverviewDashboard
      newRecruitments={latestRes.items}
      closingSoon={closingRes.items}
      upcomingExams={feeds.upcomingExams.items}
      latestUpdates={feeds.latestUpdates.items}
      initialSavedIds={latestRes.savedIds}
      initialSelectedSlug={initialSelectedSlug}
      initialDetail={initialDetail}
      isAuthenticated={Boolean(user)}
    />
  );
}

export default function Home() {
  return (
    <ServerApplicationShell>
      <React.Suspense
        fallback={
          <main className="flex flex-col gap-4">
            <h1 className="type-page-heading text-foreground">Home</h1>
            <div className="h-64 w-full rounded-lg border border-border bg-card" />
          </main>
        }
      >
        <HomeDashboardContent />
      </React.Suspense>
    </ServerApplicationShell>
  );
}
