import * as React from "react";
import type { Metadata } from "next";
import { Frame, FrameHeader, FramePanel } from "@/components/reui/frame";
import {
  evaluateCandidateEligibility,
  toCandidateEligibilityInput,
} from "@/features/eligibility/engine";
import type {
  QualificationLevel,
  ReservationCategory,
} from "@/features/eligibility/types";
import { SavedJobsClient } from "@/features/workspace/components/saved-jobs-client";
import { getCurrentCandidateProfile, requireOnboardedUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";
import {
  isEmergencyUnpublished,
  listUserSavedResources,
} from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Saved Jobs",
  robots: { index: false, follow: false },
};

function SavedJobsSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label="Loading saved jobs"
    >
      <div className="flex flex-col gap-1">
        <div className="h-8 w-44 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-full max-w-md animate-pulse rounded-md bg-muted" />
      </div>
      <Frame>
        <FramePanel className="flex flex-col gap-3">
          <div className="h-11 w-full animate-pulse rounded-md bg-muted" />
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-11 w-20 animate-pulse rounded-md bg-muted"
              />
            ))}
          </div>
        </FramePanel>
      </Frame>
      {[0, 1].map((i) => (
        <Frame key={i}>
          <FrameHeader className="gap-2">
            <div className="flex gap-2">
              <div className="h-5 w-16 animate-pulse rounded-md bg-muted" />
              <div className="h-5 w-20 animate-pulse rounded-md bg-muted" />
            </div>
            <div className="h-5 w-3/4 animate-pulse rounded-md bg-muted" />
          </FrameHeader>
          <FramePanel className="flex flex-col gap-3">
            <div className="h-4 w-48 animate-pulse rounded-md bg-muted" />
            <div className="h-11 w-full animate-pulse rounded-md bg-muted" />
          </FramePanel>
        </Frame>
      ))}
    </div>
  );
}

async function SavedContent() {
  const user = await requireOnboardedUser("/me/saved");
  const dbReady = isDatabaseConfigured();

  const [saved, profile, applications, trackedExams] = await Promise.all([
    listUserSavedResources(user.id),
    getCurrentCandidateProfile(user.id),
    dbReady
      ? prisma.userApplication.findMany({
          where: { userId: user.id },
          select: { recruitmentId: true, stage: true },
        })
      : Promise.resolve([]),
    dbReady
      ? prisma.trackedExam.findMany({
          where: { userId: user.id },
          select: { recruitmentId: true },
        })
      : Promise.resolve([]),
  ]);

  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;
  const savedJobIds = saved.jobs.map((job) => job.id);

  // Filter out source-restricted or emergency-unpublished records while preserving
  // bookmarks for closed recruitments, and re-evaluate eligibility for the user.
  const metaRows =
    dbReady && savedJobIds.length > 0
      ? await prisma.recruitment.findMany({
          where: { id: { in: savedJobIds } },
          select: {
            id: true,
            verificationState: true,
            fieldEvidenceJson: true,
            authority: { select: { code: true } },
            eligibilityRule: true,
          },
        })
      : [];

  const metaById = new Map(metaRows.map((row) => [row.id, row]));

  const visibleJobs = saved.jobs
    .filter((job) => {
      const meta = metaById.get(job.id);
      if (!meta) return true;
      return (
        !isSourceRestrictedFromPublicApi(meta.authority.code) &&
        !isEmergencyUnpublished(meta.fieldEvidenceJson)
      );
    })
    .map((job) => {
      if (!candidateInput) return job;
      const meta = metaById.get(job.id);
      if (!meta) return job;
      const rule = meta.eligibilityRule;
      const evaluated = evaluateCandidateEligibility(candidateInput, {
        cutoffDateIso:
          rule?.ageCutoffDateIso ??
          (meta.verificationState === "VERIFIED" ? rule?.cutoffDateIso : null) ??
          null,
        minAge: rule?.minAge ?? null,
        maxAgeGeneral: rule?.maxAgeGeneral ?? null,
        reservedAgeRelaxationYears: rule?.reservedRelaxation ?? null,
        categoryRelaxationYears:
          (rule?.categoryRelaxationJson as Partial<
            Record<ReservationCategory, number | null>
          > | null) ?? undefined,
        maxAgeCap: rule?.maxAgeCap ?? null,
        allowedGenders: (rule?.allowedGenders ?? []).filter(
          (g): g is "male" | "female" | "other" =>
            ["male", "female", "other"].includes(g)
        ),
        requiredQualification: ([
          "10th",
          "12th",
          "graduate",
          "postgraduate",
        ].includes(rule?.requiredLevel ?? "")
          ? rule!.requiredLevel
          : null) as QualificationLevel | null,
        requiredSpecializations: rule?.requiredSpecializations ?? [],
        minExperienceYears: rule?.minExperienceYears ?? null,
        domicileRequired: rule?.domicileRequired ?? null,
        requiredCertifications: rule?.requiredCertifications ?? [],
        physicalMedicalReq: rule?.physicalMedicalReq ?? null,
        languageReq: rule?.languageReq ?? null,
        mandatoryRulesVerified: meta.verificationState === "VERIFIED",
      });

      return {
        ...job,
        eligibility: {
          ...job.eligibility,
          overallStatus: evaluated.overallStatus,
        },
      };
    });

  const applicationStages: Record<string, string> = {};
  for (const app of applications) {
    applicationStages[app.recruitmentId] = app.stage;
  }

  const trackedIds = trackedExams.map((t) => t.recruitmentId);
  const initialLanguage =
    profile?.user.preferences?.language === "gu" ? "gu" : "en";

  return (
    <SavedJobsClient
      initialJobs={visibleJobs}
      initialApplicationStages={applicationStages}
      initialTrackedIds={trackedIds}
      initialLanguage={initialLanguage}
    />
  );
}

export default function SavedResourcesPage() {
  return (
    <main className="min-w-0">
      <React.Suspense fallback={<SavedJobsSkeleton />}>
        <SavedContent />
      </React.Suspense>
    </main>
  );
}
