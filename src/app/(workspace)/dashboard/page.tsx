import * as React from "react";
import type { Metadata } from "next";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { HomeOverviewDashboard } from "@/features/dashboard/components/home-overview-dashboard";
import { getCurrentCandidateProfile, requireOnboardedUser } from "@/lib/dal";
import {
  getDashboardHomeFeeds,
  queryDashboardRecruitments,
} from "@/server/repositories/dashboard-repository";
import { getFrontendRecruitmentBySlug } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Home",
  robots: { index: false, follow: false },
};

async function DashboardContent() {
  const user = await requireOnboardedUser("/dashboard");
  const [latestRes, closingRes, feeds] = await Promise.all([
    queryDashboardRecruitments({
      tab: "latest",
      offset: 0,
      limit: 6,
      userId: user.id,
    }),
    queryDashboardRecruitments({
      tab: "closing_soon",
      offset: 0,
      limit: 5,
      userId: user.id,
    }),
    getDashboardHomeFeeds(),
  ]);

  const initialSelectedSlug =
    latestRes.items[0]?.slug ?? closingRes.items[0]?.slug ?? null;
  const profile = await getCurrentCandidateProfile(user.id);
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
      isAuthenticated
    />
  );
}

export default function DashboardPage() {
  return (
    <React.Suspense
      fallback={
        <main className="flex flex-col gap-4">
          <h1 className="type-page-heading text-foreground">Home</h1>
          <div className="h-64 w-full rounded-lg border border-border bg-card" />
        </main>
      }
    >
      <DashboardContent />
    </React.Suspense>
  );
}
