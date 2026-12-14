import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { DashboardContent } from "@/features/dashboard/components/dashboard-view";
import type {
  CalendarEventItem,
  DeadlineItem,
  FollowedExamItem,
  RecruitmentJobItem,
  UpdateItem,
} from "@/features/dashboard/types";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { getCurrentCandidateProfile, getOptionalSessionUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import {
  listFrontendCalendarEvents,
  listFrontendExamHubs,
  listFrontendRecruitmentsPaginated,
  listFrontendUpdates,
} from "@/server/repositories/recruitment-repository";
import { isNonRecruitmentNoticeTitle } from "@/server/validation/notice-filter";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "ExamAhead aspirant dashboard for upcoming deadlines, eligibility overview, exam calendar, and Gujarat government recruitment updates.",
};

function mapUpdateCategory(
  cat: string
): Exclude<UpdateItem["category"], "all"> {
  switch (cat) {
    case "new-recruitment":
      return "new_recruitment";
    case "admit-cards":
      return "admit_card";
    case "results":
      return "result";
    case "answer-keys":
      return "answer_key";
    case "exam-schedule":
      return "exam_schedule";
    case "document-verification":
      return "doc_verification";
    default:
      return "corrigendum";
  }
}

async function DashboardDataLoader() {
  const user = await getOptionalSessionUser();
  const profile = user ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;

  const [recPage, updates, calendarEvents, examHubs, trackedRows] =
    await Promise.all([
      listFrontendRecruitmentsPaginated({
        candidateInput,
        page: 1,
        pageSize: 100,
      }),
      listFrontendUpdates(),
      listFrontendCalendarEvents(),
      listFrontendExamHubs(),
      user && isDatabaseConfigured()
        ? prisma.trackedExam.findMany({
            where: { userId: user.id },
            select: { recruitmentId: true },
          })
        : Promise.resolve([]),
    ]);

  const activeRecruitments = recPage.items.filter(
    (r) => !isNonRecruitmentNoticeTitle(r.title)
  );
  const trackedExamSet = new Set(trackedRows.map((t) => t.recruitmentId));

  const eligibilitySummary = [
    {
      state: "eligible" as const,
      label: "Eligible",
      labelGu: "પાત્ર",
      count: activeRecruitments.filter(
        (r) => r.eligibility.overallStatus === "eligible"
      ).length,
      note: "Known mandatory criteria satisfied",
      noteGu: "જાણીતી ફરજિયાત શરતો પૂર્ણ",
    },
    {
      state: "needs_verification" as const,
      label: "Needs Verification",
      labelGu: "ચકાસણી જરૂરી",
      count: activeRecruitments.filter(
        (r) => r.eligibility.overallStatus === "needs_verification"
      ).length,
      note: "Complete profile or verify official PDF",
      noteGu: "પ્રોફાઇલ પૂર્ણ કરો અથવા સત્તાવાર PDF તપાસો",
    },
    {
      state: "not_eligible" as const,
      label: "Not Eligible",
      labelGu: "અપાત્ર",
      count: activeRecruitments.filter(
        (r) => r.eligibility.overallStatus === "not_eligible"
      ).length,
      note: "Unmet mandatory age or degree rule",
      noteGu: "વય અથવા ડિગ્રીની શરત પૂર્ણ નથી",
    },
  ];

  // Prioritize open/closing_soon + eligible first, then needs_verification, then remaining
  const rankWeight = (r: (typeof activeRecruitments)[number]) => {
    const openWeight =
      r.status === "closing_soon"
        ? 0
        : r.status === "open"
          ? 1
          : r.status === "upcoming"
            ? 2
            : 4;
    const eligWeight =
      r.eligibility.overallStatus === "eligible"
        ? 0
        : r.eligibility.overallStatus === "needs_verification"
          ? 1
          : 2;
    return openWeight * 10 + eligWeight;
  };

  const rankedRecruitments = [...activeRecruitments].sort(
    (a, b) => rankWeight(a) - rankWeight(b)
  );

  const jobs: RecruitmentJobItem[] = rankedRecruitments.slice(0, 8).map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    titleGu: r.titleGu,
    authority: r.authority,
    department: (["GPSC", "GSSSB", "GPSSB"].includes(r.authorityShort)
      ? r.authorityShort
      : "OTHER") as RecruitmentJobItem["department"],
    adNumber: r.adNumber,
    status: r.status,
    qualification:
      r.qualificationShort && r.qualificationShort !== "Verify official notification PDF"
        ? r.qualificationShort
        : null,
    qualificationGu:
      r.qualificationShortGu && r.qualificationShortGu !== "સત્તાવાર નોટિફિકેશન PDF તપાસો"
        ? r.qualificationShortGu
        : null,
    vacancies: r.vacancies.total,
    salary:
      r.salary.displayLabel && r.salary.displayLabel !== "As per official notification"
        ? r.salary.displayLabel
        : null,
    eligibility: r.eligibility.overallStatus,
    eligibilityReason:
      r.eligibility.checks[0]?.reason ?? "Verify criteria against official notification.",
    eligibilityReasonGu: "સત્તાવાર જાહેરાત સામે પાત્રતા ચકાસો.",
    lastDate: r.dates.applicationDeadline.label,
    feeDate: r.dates.feeDeadline.label,
    examDate: r.dates.examDate.label,
    officialUrl: r.sourceUrl,
  }));

  // Prioritize actionable deadlines strictly by earliest upcoming IST daysRemaining
  const deadlines: DeadlineItem[] = activeRecruitments
    .filter(
      (r) =>
        r.status !== "closed" &&
        r.status !== "cancelled" &&
        r.dates.daysRemaining !== null &&
        r.dates.daysRemaining >= 0 &&
        Boolean(r.dates.applicationDeadline.label)
    )
    .sort((a, b) => (a.dates.daysRemaining ?? 999) - (b.dates.daysRemaining ?? 999))
    .slice(0, 5)
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      titleGu: r.titleGu,
      authority: r.authorityShort,
      adNumber: r.adNumber,
      kind: "application" as const,
      dueDateLabel: r.dates.applicationDeadline.label ?? "",
      dueDateLabelGu: r.dates.applicationDeadline.label ?? "",
      daysRemaining: r.dates.daysRemaining ?? 0,
      urgent: (r.dates.daysRemaining ?? 99) <= 5,
      officialUrl: r.sourceUrl,
    }));

  const mappedUpdates: UpdateItem[] = updates.slice(0, 12).map((u) => ({
    id: u.id,
    slug: u.slug,
    title: u.title,
    titleGu: u.titleGu,
    authority: u.authorityShort,
    relatedExam: u.recruitmentTitle,
    publishedTime: u.publishedLabel,
    adNumber: u.adNumber,
    typeLabel: u.typeLabel,
    typeLabelGu: u.typeLabelGu,
    category: mapUpdateCategory(u.category),
    officialUrl: u.sourceUrl,
  }));

  const mappedEvents: CalendarEventItem[] = calendarEvents.map((e) => ({
    id: e.id,
    dateIso: e.dateIso,
    title: e.title,
    titleGu: e.titleGu,
    authority: e.authorityShort,
    category: (e.type === "admit_card"
      ? "admit_card"
      : e.type === "fee_deadline"
        ? "fee"
        : e.type === "application_start" || e.type === "application_close"
          ? "application"
          : "exam") as CalendarEventItem["category"],
    confirmed: e.status === "confirmed",
    status: e.status,
    timeIst: e.startTimeIst ?? undefined,
  }));

  const trackedHubs = examHubs.filter((h) => trackedExamSet.has(h.id));
  const examSource = trackedHubs.length > 0 ? trackedHubs : examHubs.slice(0, 4);
  const followedExams: FollowedExamItem[] = examSource.map((h) => ({
    id: h.id,
    slug: h.slug,
    name: h.title,
    nameGu: h.titleGu,
    authority: h.authorityShort,
    nextMilestone: h.nextExamDateLabel,
    nextMilestoneGu: h.nextExamDateLabel,
    isTracked: trackedExamSet.has(h.id),
  }));

  return (
    <DashboardContent
      initialData={{
        userName: user?.name ?? null,
        scopedTotalCount: activeRecruitments.length,
        hasTrackedExams: trackedHubs.length > 0,
        jobs,
        deadlines,
        eligibilitySummary,
        updates: mappedUpdates,
        events: mappedEvents,
        followedExams,
      }}
    />
  );
}

export default function DashboardPage() {
  return (
    <ProtectedGate callbackPath="/dashboard">
      <React.Suspense fallback={<LoadingState />}>
        <DashboardDataLoader />
      </React.Suspense>
    </ProtectedGate>
  );
}
