"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, BookOpen, CalendarDays, FileCheck2 } from "lucide-react";
import { ApplicationShell } from "@/components/layout/application-shell";
import { PageContainer } from "@/components/layout/primitives";
import { ErrorState } from "@/components/shared/state-panels";
import { NewRecruitments } from "@/features/dashboard/components/new-recruitments";
import { UpcomingDeadlinesPanel } from "@/features/dashboard/components/upcoming-deadlines-panel";
import { LatestUpdates } from "@/features/dashboard/components/latest-updates";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type {
  DashboardHomeFeeds,
  DeadlineItem,
  UpdateItem,
} from "@/features/dashboard/types";

export const DashboardShell = ApplicationShell;

export interface DashboardInitialData {
  userName?: string | null;
  feeds: DashboardHomeFeeds;
}

export function DashboardContent({
  initialData,
}: {
  initialData?: DashboardInitialData;
}) {
  const { locale } = useDashboard();
  const gu = locale === "gu";
  const feeds = initialData?.feeds;

  const closingSoonItems: DeadlineItem[] = (feeds?.closingSoon.items ?? []).map(
    (item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      titleGu: item.titleGu,
      authority: item.authorityShort,
      adNumber: item.adNumber,
      kind: "application",
      dueDateLabel: item.applicationCloseLabel ?? "",
      dueDateLabelGu: item.applicationCloseLabel ?? "",
      daysRemaining: item.daysRemaining,
      urgent: item.urgent,
      officialUrl: item.sourceUrl,
    })
  );

  const updateItems: UpdateItem[] = (feeds?.latestUpdates.items ?? []).map(
    (u) => ({
      id: u.id,
      slug: u.slug,
      title: u.title,
      titleGu: u.titleGu,
      authority: u.authority,
      relatedExam: u.relatedExam,
      publishedTime: u.publishedLabel,
      adNumber: u.adNumber,
      typeLabel: u.typeLabel,
      typeLabelGu: u.typeLabelGu,
      category: u.category,
      officialUrl: u.officialUrl,
    })
  );

  const upcomingExams = feeds?.upcomingExams.items ?? [];

  return (
    <PageContainer lang={locale} className="flex flex-col gap-5 sm:gap-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
            {gu ? "મુખ્ય પાનું" : "Home"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {gu
              ? "નવી સરકારી ભરતીઓ, અંતિમ તારીખો અને પરીક્ષાના તાજા અપડેટ્સ."
              : "Latest government recruitments, closing deadlines, and exam updates."}
          </p>
        </div>
        {feeds?.lastCheckedIst ? (
          <p className="text-xs text-muted-foreground tabular-nums">
            {gu ? "છેલ્લો સ્ત્રોત સિંક: " : "Last source sync: "}
            {feeds.lastCheckedIst} IST
          </p>
        ) : null}
      </header>

      {/* DOM & mobile order: New Recruitments -> Closing Soon -> Latest Updates -> Upcoming Exams -> Activity & Study */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
        <div className="min-w-0 lg:col-span-8 lg:col-start-1 lg:row-start-1">
          <NewRecruitments
            status={feeds?.newRecruitments.status ?? "empty"}
            items={feeds?.newRecruitments.items ?? []}
          />
        </div>

        <div className="min-w-0 lg:col-span-4 lg:col-start-9 lg:row-start-1">
          {feeds?.closingSoon.status === "error" ? (
            <ErrorState
              title={gu ? "અંતિમ તારીખો લોડ થઈ શકી નથી" : "Unable to load closing deadlines"}
              description={
                gu
                  ? "મહેરબાની કરીને થોડીવારમાં ફરી પ્રયાસ કરો અથવા Jobs તપાસો."
                  : "Please try again shortly or browse Jobs directly."
              }
            />
          ) : (
            <UpcomingDeadlinesPanel deadlines={closingSoonItems} />
          )}
        </div>

        <div className="min-w-0 lg:col-span-8 lg:col-start-1 lg:row-start-2">
          {feeds?.latestUpdates.status === "error" ? (
            <ErrorState
              title={gu ? "પરીક્ષા અપડેટ્સ લોડ થઈ શક્યા નથી" : "Unable to load exam updates"}
              description={
                gu
                  ? "અપડેટ્સ હાલમાં ઉપલબ્ધ નથી."
                  : "Exam updates are temporarily unavailable."
              }
            />
          ) : (
            <LatestUpdates updates={updateItems} />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:col-span-4 lg:col-start-9 lg:row-start-2">
          <section
            aria-labelledby="upcoming-exams-heading"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <h2
                id="upcoming-exams-heading"
                className="text-base font-semibold text-foreground"
              >
                {gu ? "આગામી પરીક્ષાઓ" : "Upcoming Exams"}
              </h2>
              <Link
                href="/exams/calendar"
                className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-link hover:underline"
              >
                <CalendarDays className="size-3.5" aria-hidden="true" />
                <span>{gu ? "કેલેન્ડર" : "Calendar"}</span>
              </Link>
            </div>

            {feeds?.upcomingExams.status === "error" ? (
              <p className="py-2 text-xs text-danger-foreground">
                {gu
                  ? "આગામી પરીક્ષાઓ લોડ થઈ શકી નથી."
                  : "Unable to load upcoming exams."}
              </p>
            ) : upcomingExams.length === 0 ? (
              <p className="py-2 text-xs text-muted-foreground">
                {gu
                  ? "હાલમાં કોઈ આગામી પરીક્ષા તારીખ નોંધાયેલ નથી."
                  : "No upcoming exam dates scheduled yet."}
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border-subtle">
                {upcomingExams.map((ev) => (
                  <li key={ev.id} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground tabular-nums">
                        {gu ? ev.dateLabelGu : ev.dateLabel}
                      </span>
                      <span>
                        {ev.authority}
                        {ev.status === "tentative"
                          ? gu
                            ? " · સંભવિત"
                            : " · Tentative"
                          : ""}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      {gu ? ev.titleGu : ev.title}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="quick-workspace-heading"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
          >
            <h2
              id="quick-workspace-heading"
              className="text-base font-semibold text-foreground"
            >
              {gu ? "મારી પ્રવૃત્તિ અને તૈયારી" : "Activity & Study"}
            </h2>
            <div className="flex flex-col gap-2">
              <Link
                href="/me/applications"
                className="flex min-h-10 items-center justify-between rounded-md border border-border-subtle px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-hover active:bg-active disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="inline-flex items-center gap-2">
                  <FileCheck2 className="size-4 text-primary" aria-hidden="true" />
                  <span>{gu ? "મારી અરજીઓ" : "My Applications"}</span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link
                href="/me/saved"
                className="flex min-h-10 items-center justify-between rounded-md border border-border-subtle px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="inline-flex items-center gap-2">
                  <Bookmark className="size-4 text-primary" aria-hidden="true" />
                  <span>{gu ? "સાચવેલ ભરતીઓ" : "Saved Jobs"}</span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link
                href="/preparation"
                className="flex min-h-10 items-center justify-between rounded-md border border-border-subtle px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="size-4 text-primary" aria-hidden="true" />
                  <span>{gu ? "અભ્યાસક્રમ અને પેપરો" : "Syllabus & Previous Papers"}</span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </PageContainer>
  );
}
