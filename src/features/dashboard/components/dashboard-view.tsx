"use client";

import * as React from "react";
import { ApplicationShell } from "@/components/layout/application-shell";
import { PageContainer } from "@/components/layout/primitives";
import { ApplicationsOverview } from "@/features/dashboard/components/applications-overview";
import { EligibilityOverview } from "@/features/dashboard/components/eligibility-overview";
import { ExamCalendar } from "@/features/dashboard/components/exam-calendar";
import { LatestUpdates } from "@/features/dashboard/components/latest-updates";
import { PreparationOverview } from "@/features/dashboard/components/preparation-overview";
import { RecommendedJobs } from "@/features/dashboard/components/recommended-jobs";
import { UpcomingDeadlinesPanel } from "@/features/dashboard/components/upcoming-deadlines-panel";
import { WelcomeBanner } from "@/features/dashboard/components/welcome-banner";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type {
  CalendarEventItem,
  DeadlineItem,
  EligibilitySummaryItem,
  FollowedExamItem,
  RecruitmentJobItem,
  UpdateItem,
} from "@/features/dashboard/types";

export const DashboardShell = ApplicationShell;

export interface DashboardInitialData {
  userName?: string | null;
  scopedTotalCount?: number;
  hasTrackedExams?: boolean;
  deadlines?: DeadlineItem[];
  eligibilitySummary?: EligibilitySummaryItem[];
  jobs?: RecruitmentJobItem[];
  events?: CalendarEventItem[];
  updates?: UpdateItem[];
  followedExams?: FollowedExamItem[];
}

export function DashboardContent({
  initialData,
}: {
  initialData?: DashboardInitialData;
}) {
  const { locale } = useDashboard();
  const urgentCount = (initialData?.deadlines ?? []).filter((d) => d.urgent).length;

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <WelcomeBanner userName={initialData?.userName} urgentCount={urgentCount} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <UpcomingDeadlinesPanel deadlines={initialData?.deadlines} />
        </div>
        <div className="lg:col-span-5">
          <EligibilityOverview
            summary={initialData?.eligibilitySummary}
            scopedTotalCount={initialData?.scopedTotalCount}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <RecommendedJobs jobs={initialData?.jobs} />
        </div>
        <div className="lg:col-span-5">
          <ExamCalendar events={initialData?.events} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LatestUpdates updates={initialData?.updates} />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-5">
          <ApplicationsOverview />
          <PreparationOverview
            exams={initialData?.followedExams}
            hasTrackedExams={initialData?.hasTrackedExams}
          />
        </div>
      </div>
    </PageContainer>
  );
}
