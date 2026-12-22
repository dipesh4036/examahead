import * as React from "react";
import type { Metadata } from "next";
import { Frame, FrameHeader, FramePanel } from "@/components/reui/frame";
import {
  ApplicationsTrackerClient,
  type AvailableRecruitmentOption,
  type TrackedApplicationItem,
} from "@/features/workspace/components/applications-tracker-client";
import { requireOnboardedUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";
import { isEmergencyUnpublished } from "@/server/repositories/recruitment-repository";
import { isNonRecruitmentNoticeTitle } from "@/server/validation/notice-filter";

export const metadata: Metadata = {
  title: "My Applications",
  robots: { index: false, follow: false },
};

function ApplicationsSkeleton() {
  return (
    <div
      className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-6"
      aria-busy="true"
      aria-label="Loading applications tracker"
    >
      <div className="flex flex-col gap-2">
        <div className="h-8 w-52 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
      </div>
      <div className="h-16 w-full animate-pulse rounded-lg border border-border bg-card motion-reduce:animate-none" />
      <Frame>
        <FrameHeader>
          <div className="h-5 w-40 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
          <div className="h-4 w-64 max-w-full animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
        </FrameHeader>
        <FramePanel>
          <div className="grid grid-cols-1 gap-3 min-[300px]:grid-cols-2 lg:grid-cols-4">
            <div className="h-12 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
            <div className="h-12 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
            <div className="h-12 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
            <div className="h-12 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
          </div>
        </FramePanel>
      </Frame>
      <Frame>
        <FrameHeader>
          <div className="h-5 w-56 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
        </FrameHeader>
        <FramePanel>
          <div className="h-28 w-full animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
        </FramePanel>
      </Frame>
    </div>
  );
}

async function ApplicationsContent() {
  const user = await requireOnboardedUser("/me/applications");

  const [rawApplications, trackedExams, recruitmentRows] = isDatabaseConfigured()
    ? await Promise.all([
        prisma.userApplication.findMany({
          where: { userId: user.id },
          include: {
            history: { orderBy: { createdAt: "desc" } },
            recruitment: {
              include: { authority: true },
            },
          },
          orderBy: { updatedAt: "desc" },
        }),
        prisma.trackedExam.findMany({
          where: { userId: user.id },
          select: { recruitmentId: true },
        }),
        prisma.recruitment.findMany({
          include: {
            authority: true,
            importantDates: {
              where: { kind: "application_close" },
              select: { dateIso: true },
            },
          },
          orderBy: [{ createdAt: "desc" }, { id: "asc" }],
          take: 50,
        }),
      ])
    : [[], [], []];

  const initialApplications: TrackedApplicationItem[] = rawApplications.map(
    (app) => ({
      id: app.id,
      recruitmentId: app.recruitmentId,
      stage: app.stage,
      appliedDateIso: app.appliedDateIso,
      notes: app.notes,
      updatedAtIso: app.updatedAt.toISOString(),
      recruitment: {
        id: app.recruitment.id,
        slug: app.recruitment.slug,
        title: app.recruitment.title,
        titleGu: app.recruitment.titleGu,
        adNumber: app.recruitment.adNumber,
        authorityCode: app.recruitment.authority.code,
        authorityName: app.recruitment.authority.name,
        sourceUrl: app.recruitment.sourceUrl,
      },
      history: app.history.map((h) => ({
        id: h.id,
        stage: h.stage,
        dateIso: h.dateIso,
        note: h.note,
        createdAtIso: h.createdAt.toISOString(),
      })),
    })
  );

  const initialTrackedExamIds = trackedExams.map((t) => t.recruitmentId);
  const availableRecruitments: AvailableRecruitmentOption[] = recruitmentRows
    .filter(
      (r) =>
        !isNonRecruitmentNoticeTitle(r.title) &&
        !isEmergencyUnpublished(r.fieldEvidenceJson) &&
        !isSourceRestrictedFromPublicApi(r.authority.code)
    )
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      titleGu: r.titleGu ?? r.title,
      adNumber: r.adNumber,
      authorityShort:
        r.authority.code === "GPSC_OJAS"
          ? "GPSC"
          : (r.authority.code as AvailableRecruitmentOption["authorityShort"]),
      sourceUrl: r.sourceUrl,
      applicationDeadlineIso: r.importantDates[0]?.dateIso ?? null,
    }));

  return (
    <main className="min-w-0">
      <ApplicationsTrackerClient
        initialApplications={initialApplications}
        initialTrackedExamIds={initialTrackedExamIds}
        availableRecruitments={availableRecruitments}
      />
    </main>
  );
}

export default function ApplicationsPage() {
  return (
    <React.Suspense fallback={<ApplicationsSkeleton />}>
      <ApplicationsContent />
    </React.Suspense>
  );
}
