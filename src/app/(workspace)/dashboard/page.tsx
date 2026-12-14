import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { DashboardContent } from "@/features/dashboard/components/dashboard-view";
import { toCandidateEligibilityInput } from "@/features/eligibility/engine";
import { getCurrentCandidateProfile, getOptionalSessionUser } from "@/lib/dal";
import {
  listFrontendCalendarEvents,
  listFrontendExamHubs,
  listFrontendRecruitments,
  listFrontendUpdates,
} from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "ExamAhead aspirant dashboard for upcoming deadlines, eligibility overview, exam calendar, and Gujarat government recruitment updates.",
};

async function DashboardDataLoader() {
  const user = await getOptionalSessionUser();
  const profile = user ? await getCurrentCandidateProfile(user.id) : null;
  const candidateInput = profile ? toCandidateEligibilityInput(profile) : null;

  const [recruitments, updates, calendarEvents, examHubs] = await Promise.all([
    listFrontendRecruitments(candidateInput),
    listFrontendUpdates(),
    listFrontendCalendarEvents(),
    listFrontendExamHubs(),
  ]);

  const eligibilitySummary = [
    {
      state: "eligible" as const,
      label: "Eligible",
      labelGu: "પાત્ર",
      count: recruitments.filter((r) => r.eligibility.overallStatus === "eligible").length,
      note: "Known mandatory criteria satisfied",
      noteGu: "જાણીતી ફરજિયાત શરતો પૂર્ણ",
    },
    {
      state: "needs_verification" as const,
      label: "Needs Verification",
      labelGu: "ચકાસણી જરૂરી",
      count: recruitments.filter((r) => r.eligibility.overallStatus === "needs_verification").length,
      note: "Complete profile or verify official PDF",
      noteGu: "પ્રોફાઇલ પૂર્ણ કરો અથવા સત્તાવાર PDF તપાસો",
    },
    {
      state: "not_eligible" as const,
      label: "Not Eligible",
      labelGu: "અપાત્ર",
      count: recruitments.filter((r) => r.eligibility.overallStatus === "not_eligible").length,
      note: "Unmet mandatory age or degree rule",
      noteGu: "વય અથવા ડિગ્રીની શરત પૂર્ણ નથી",
    },
  ];

  const jobs = recruitments.slice(0, 10).map((r) => ({
    id: r.id,
    title: r.title,
    titleGu: r.titleGu,
    authority: r.authority,
    department: (["GPSC", "GSSSB", "GPSSB"].includes(r.authorityShort)
      ? r.authorityShort
      : "OTHER") as "GPSC" | "GSSSB" | "GPSSB" | "OTHER",
    adNumber: r.adNumber,
    qualification: r.qualificationShort,
    qualificationGu: r.qualificationShortGu,
    vacancies: String(r.vacancies.total),
    salary: r.salary.displayLabel,
    eligibility: r.eligibility.overallStatus,
    eligibilityReason: "Verify criteria against official notification.",
    eligibilityReasonGu: "સત્તાવાર જાહેરાત સામે પાત્રતા ચકાસો.",
    lastDate: r.dates.applicationDeadline.label ?? "Check notice",
    feeDate: r.dates.feeDeadline.label ?? "Check notice",
    examDate: r.dates.examDate.label ?? "Not announced",
    officialUrl: r.sourceUrl,
  }));

  const deadlines = recruitments
    .filter((r) => r.dates.daysRemaining !== null && r.dates.daysRemaining >= 0)
    .slice(0, 4)
    .map((r) => ({
      id: r.id,
      targetJobId: r.id,
      title: r.title,
      titleGu: r.titleGu,
      authority: r.authorityShort,
      adNumber: r.adNumber,
      kind: "application" as const,
      dueDateLabel: r.dates.applicationDeadline.label ?? "",
      dueDateLabelGu: r.dates.applicationDeadline.label ?? "",
      daysRemaining: r.dates.daysRemaining ?? 0,
      urgent: (r.dates.daysRemaining ?? 99) <= 5,
    }));

  const mappedUpdates = updates.slice(0, 12).map((u) => ({
    id: u.id,
    title: u.title,
    titleGu: u.titleGu,
    authority: u.authorityShort,
    relatedExam: u.recruitmentTitle,
    publishedTime: u.publishedLabel,
    adNumber: u.adNumber,
    typeLabel: u.typeLabel,
    typeLabelGu: u.typeLabelGu,
    category: (u.category === "admit-cards"
      ? "admit_card"
      : u.category === "results"
        ? "result"
        : u.category === "answer-keys"
          ? "answer_key"
          : "corrigendum") as "admit_card" | "result" | "answer_key" | "corrigendum",
  }));

  const mappedEvents = calendarEvents.map((e) => ({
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
          : "exam") as "exam" | "application" | "admit_card" | "fee",
    confirmed: e.status !== "tentative",
    timeIst: e.startTimeIst ?? undefined,
  }));

  const followedExams = examHubs.slice(0, 4).map((h) => ({
    id: h.id,
    name: h.title,
    nameGu: h.titleGu,
    authority: h.authorityShort,
    nextMilestone: h.nextExamDateLabel ?? "Date not announced",
    nextMilestoneGu: h.nextExamDateLabel ?? "તારીખ જાહેર નથી",
    pyqRange: "Papers",
  }));

  return (
    <DashboardContent
      initialData={{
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
