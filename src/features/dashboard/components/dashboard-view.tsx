"use client";

import * as React from "react";
import { SessionProvider } from "next-auth/react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { PageContainer } from "@/components/layout/primitives";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApplicationsOverview } from "@/features/dashboard/components/applications-overview";
import { EligibilityOverview } from "@/features/dashboard/components/eligibility-overview";
import { ExamCalendar } from "@/features/dashboard/components/exam-calendar";
import { LatestUpdates } from "@/features/dashboard/components/latest-updates";
import { PreparationOverview } from "@/features/dashboard/components/preparation-overview";
import { RecommendedJobs } from "@/features/dashboard/components/recommended-jobs";
import { UpcomingDeadlinesPanel } from "@/features/dashboard/components/upcoming-deadlines-panel";
import { WelcomeBanner } from "@/features/dashboard/components/welcome-banner";
import {
  DashboardProvider,
  useDashboard,
} from "@/features/dashboard/context/dashboard-context";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <DashboardProvider>
        <TooltipProvider>
          <div className="flex min-h-screen w-full bg-background text-foreground">
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              Skip to main content
            </a>

            <AppSidebar />

            <div className="flex min-w-0 flex-1 flex-col">
              <AppHeader />
              <main
                id="main-content"
                tabIndex={-1}
                className="flex flex-1 flex-col gap-6 p-4 pb-24 outline-none md:p-5 md:pb-6 lg:p-6"
              >
                {children}
              </main>
            </div>

            <MobileNavigation />
          </div>
        </TooltipProvider>
      </DashboardProvider>
    </SessionProvider>
  );
}

export function DashboardContent() {
  const { locale } = useDashboard();

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <WelcomeBanner />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <UpcomingDeadlinesPanel />
        </div>
        <div className="lg:col-span-5">
          <EligibilityOverview />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <RecommendedJobs />
        </div>
        <div className="lg:col-span-5">
          <ExamCalendar />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LatestUpdates />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-5">
          <ApplicationsOverview />
          <PreparationOverview />
        </div>
      </div>
    </PageContainer>
  );
}
