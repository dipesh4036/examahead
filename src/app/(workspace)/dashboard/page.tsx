import * as React from "react";
import type { Metadata } from "next";
import { Frame, FrameHeader, FramePanel } from "@/components/reui/frame";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import {
  PersonalWorkspaceClient,
  type WorkspaceApplicationItem,
  type WorkspaceDeadlineItem,
  type WorkspaceExamEventItem,
  type WorkspaceNotificationItem,
  type WorkspaceRecruitmentItem,
  type WorkspaceSavedJobItem,
} from "@/features/workspace/components/personal-workspace-client";
import { getTodayIstIso } from "@/lib/dates";
import { getCurrentCandidateProfile, requireOnboardedUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import {
  listFrontendRecruitmentsPaginated,
  listUserSavedResources,
} from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Personal Workspace",
  robots: { index: false, follow: false },
};

function toAuthorityShort(code: string | null | undefined): string {
  if (!code) return "OTHER";
  return code === "GPSC_OJAS" ? "GPSC" : code;
}

function computeDaysRemainingIst(deadlineIso: string, todayIstIso: string): number | null {
  const target = new Date(`${deadlineIso}T00:00:00Z`);
  const today = new Date(`${todayIstIso}T00:00:00Z`);
  if (Number.isNaN(target.getTime()) || Number.isNaN(today.getTime())) return null;
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

async function PersonalWorkspaceContent() {
  const user = await requireOnboardedUser("/dashboard");
  const profile = await getCurrentCandidateProfile(user.id);
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;
  const dbReady = isDatabaseConfigured();
  const todayIstIso = getTodayIstIso();

  const [
    recruitmentsRes,
    savedResources,
    rawApplications,
    trackedRows,
    rawNotifications,
  ] = await Promise.all([
    listFrontendRecruitmentsPaginated({
      filters: {},
      pageSize: 30,
      candidateInput,
      userId: user.id,
    }),
    listUserSavedResources(user.id),
    dbReady
      ? prisma.userApplication.findMany({
          where: { userId: user.id },
          include: {
            recruitment: {
              select: {
                id: true,
                slug: true,
                title: true,
                titleGu: true,
                adNumber: true,
                status: true,
                authority: { select: { code: true } },
                importantDates: {
                  where: { kind: "application_close" },
                  select: { dateIso: true },
                  take: 1,
                },
              },
            },
          },
          orderBy: { updatedAt: "desc" },
          take: 10,
        })
      : Promise.resolve([]),
    dbReady
      ? prisma.trackedExam.findMany({
          where: { userId: user.id },
          select: { recruitmentId: true },
        })
      : Promise.resolve([]),
    dbReady
      ? prisma.userNotification.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 8,
        })
      : Promise.resolve([]),
  ]);

  const personalRecruitmentIds = Array.from(
    new Set([
      ...trackedRows.map((row) => row.recruitmentId),
      ...rawApplications.map((app) => app.recruitmentId),
    ])
  );

  const rawCalendarEvents =
    dbReady && personalRecruitmentIds.length > 0
      ? await prisma.calendarEvent.findMany({
          where: {
            recruitmentId: { in: personalRecruitmentIds },
            dateIso: { gte: todayIstIso },
          },
          include: {
            recruitment: {
              select: {
                slug: true,
                authority: { select: { code: true } },
              },
            },
            exam: {
              select: {
                authority: { select: { code: true } },
              },
            },
          },
          orderBy: [{ dateIso: "asc" }, { id: "asc" }],
          take: 8,
        })
      : [];

  // 2. Relevant recruitments (eligible first, then needs_verification)
  const matchedRecruitments = recruitmentsRes.items.filter(
    (item) =>
      item.eligibility.overallStatus === "eligible" ||
      item.eligibility.overallStatus === "needs_verification"
  );
  matchedRecruitments.sort((a, b) => {
    const aRank = a.eligibility.overallStatus === "eligible" ? 0 : 1;
    const bRank = b.eligibility.overallStatus === "eligible" ? 0 : 1;
    return aRank - bRank;
  });

  const relevantRecruitments: WorkspaceRecruitmentItem[] = matchedRecruitments
    .slice(0, 6)
    .map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      titleGu: item.titleGu,
      authorityShort: item.authorityShort,
      adNumber: item.adNumber,
      eligibilityStatus: item.eligibility.overallStatus,
      deadlineIso: item.dates.applicationDeadlineIso,
      deadlineLabel: item.dates.applicationDeadline.label,
      vacanciesTotal: item.vacancies.total,
    }));

  // 1. Personalized upcoming deadlines (from saved, applied, and eligible open recruitments)
  const deadlineMap = new Map<string, WorkspaceDeadlineItem>();

  for (const job of savedResources.jobs) {
    const deadlineIso = job.dates.applicationDeadlineIso;
    if (!deadlineIso || deadlineIso < todayIstIso) continue;
    deadlineMap.set(job.id, {
      id: job.id,
      slug: job.slug,
      title: job.title,
      titleGu: job.titleGu,
      authorityShort: job.authorityShort,
      adNumber: job.adNumber,
      deadlineIso,
      daysRemaining: computeDaysRemainingIst(deadlineIso, todayIstIso),
      sourceLabel: "saved",
    });
  }

  for (const app of rawApplications) {
    const deadlineIso = app.recruitment.importantDates[0]?.dateIso ?? null;
    if (!deadlineIso || deadlineIso < todayIstIso) continue;
    if (!deadlineMap.has(app.recruitment.id)) {
      deadlineMap.set(app.recruitment.id, {
        id: app.recruitment.id,
        slug: app.recruitment.slug,
        title: app.recruitment.title,
        titleGu: app.recruitment.titleGu ?? app.recruitment.title,
        authorityShort: toAuthorityShort(app.recruitment.authority?.code),
        adNumber: app.recruitment.adNumber,
        deadlineIso,
        daysRemaining: computeDaysRemainingIst(deadlineIso, todayIstIso),
        sourceLabel: "applied",
      });
    }
  }

  for (const item of matchedRecruitments) {
    if (item.eligibility.overallStatus !== "eligible") continue;
    const deadlineIso = item.dates.applicationDeadlineIso;
    if (!deadlineIso || deadlineIso < todayIstIso) continue;
    if (!deadlineMap.has(item.id)) {
      deadlineMap.set(item.id, {
        id: item.id,
        slug: item.slug,
        title: item.title,
        titleGu: item.titleGu,
        authorityShort: item.authorityShort,
        adNumber: item.adNumber,
        deadlineIso,
        daysRemaining: computeDaysRemainingIst(deadlineIso, todayIstIso),
        sourceLabel: "eligible",
      });
    }
  }

  const deadlines = Array.from(deadlineMap.values())
    .sort((a, b) => a.deadlineIso.localeCompare(b.deadlineIso))
    .slice(0, 6);

  // 3. Saved jobs quick list
  const savedJobs: WorkspaceSavedJobItem[] = savedResources.jobs
    .slice(0, 6)
    .map((job) => ({
      id: job.id,
      slug: job.slug,
      title: job.title,
      titleGu: job.titleGu,
      authorityShort: job.authorityShort,
      adNumber: job.adNumber,
      status: job.status,
      deadlineIso: job.dates.applicationDeadlineIso,
    }));

  // 4. Application progress quick list
  const applications: WorkspaceApplicationItem[] = rawApplications
    .slice(0, 6)
    .map((app) => ({
      id: app.id,
      recruitmentId: app.recruitmentId,
      recruitmentSlug: app.recruitment.slug,
      title: app.recruitment.title,
      titleGu: app.recruitment.titleGu ?? app.recruitment.title,
      authorityShort: toAuthorityShort(app.recruitment.authority?.code),
      adNumber: app.recruitment.adNumber,
      stage: app.stage,
      appliedDateIso: app.appliedDateIso,
    }));

  // 5. Upcoming personal exams
  const upcomingExams: WorkspaceExamEventItem[] = rawCalendarEvents
    .slice(0, 6)
    .map((ev) => ({
      id: ev.id,
      recruitmentSlug: ev.recruitment?.slug ?? "",
      title: ev.title,
      titleGu: ev.titleGu ?? ev.title,
      authorityShort: toAuthorityShort(
        ev.recruitment?.authority?.code ?? ev.exam?.authority?.code
      ),
      dateIso: ev.dateIso,
      startTimeIst: ev.startTimeIst,
      eventType: ev.eventType,
      status: ev.status,
    }));

  // 6. Relevant notifications
  const notifications: WorkspaceNotificationItem[] = rawNotifications
    .slice(0, 6)
    .map((notif) => ({
      id: notif.id,
      category: notif.category,
      title: notif.title,
      titleGu: notif.titleGu ?? notif.title,
      recruitmentSlug: notif.recruitmentSlug,
      unread: notif.unread,
      createdAtIso: notif.createdAt.toISOString().slice(0, 10),
    }));

  const initialLanguage =
    profile?.user?.preferences?.language === "gu" ? "gu" : "en";
  const hasCompleteProfile = Boolean(
    profile &&
      profile.dateOfBirth &&
      profile.educations &&
      profile.educations.length > 0
  );

  return (
    <PersonalWorkspaceClient
      userName={profile?.fullName || user.name || null}
      initialLanguage={initialLanguage}
      hasCompleteProfile={hasCompleteProfile}
      deadlines={deadlines}
      relevantRecruitments={relevantRecruitments}
      savedJobs={savedJobs}
      applications={applications}
      upcomingExams={upcomingExams}
      notifications={notifications}
    />
  );
}

function WorkspaceSkeleton() {
  return (
    <main className="flex min-w-0 flex-col gap-6" aria-busy="true">
      <div className="flex flex-col gap-2">
        <div className="h-8 w-56 animate-pulse rounded-sm bg-muted" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-sm bg-muted" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Frame key={idx} spacing="sm">
            <FrameHeader>
              <div className="h-4 w-40 animate-pulse rounded-sm bg-muted" />
              <div className="h-3 w-64 max-w-full animate-pulse rounded-sm bg-muted" />
            </FrameHeader>
            <FramePanel>
              <div className="flex flex-col gap-3">
                <div className="h-11 w-full animate-pulse rounded-sm bg-muted" />
                <div className="h-11 w-full animate-pulse rounded-sm bg-muted" />
              </div>
            </FramePanel>
          </Frame>
        ))}
      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <React.Suspense fallback={<WorkspaceSkeleton />}>
      <PersonalWorkspaceContent />
    </React.Suspense>
  );
}
