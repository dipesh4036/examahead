"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  Languages,
} from "lucide-react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { formatIstShortDate } from "@/lib/dates";
import type { EligibilityState } from "@/lib/domain-types";

export interface WorkspaceDeadlineItem {
  id: string;
  slug: string;
  title: string;
  titleGu: string;
  authorityShort: string;
  adNumber: string;
  deadlineIso: string;
  daysRemaining: number | null;
  sourceLabel: "saved" | "applied" | "eligible";
}

export interface WorkspaceRecruitmentItem {
  id: string;
  slug: string;
  title: string;
  titleGu: string;
  authorityShort: string;
  adNumber: string;
  eligibilityStatus: EligibilityState;
  deadlineIso: string | null;
  deadlineLabel: string | null;
  vacanciesTotal: number | null;
}

export interface WorkspaceSavedJobItem {
  id: string;
  slug: string;
  title: string;
  titleGu: string;
  authorityShort: string;
  adNumber: string;
  status: string;
  deadlineIso: string | null;
}

export interface WorkspaceApplicationItem {
  id: string;
  recruitmentId: string;
  recruitmentSlug: string;
  title: string;
  titleGu: string;
  authorityShort: string;
  adNumber: string;
  stage: string;
  appliedDateIso: string | null;
}

export interface WorkspaceExamEventItem {
  id: string;
  recruitmentSlug: string;
  title: string;
  titleGu: string;
  authorityShort: string;
  dateIso: string;
  startTimeIst: string | null;
  eventType: string;
  status: string;
}

export interface WorkspaceNotificationItem {
  id: string;
  category: string;
  title: string;
  titleGu: string;
  recruitmentSlug: string | null;
  unread: boolean;
  createdAtIso: string;
}

export interface PersonalWorkspaceClientProps {
  userName: string | null;
  initialLanguage: "en" | "gu";
  hasCompleteProfile: boolean;
  deadlines: WorkspaceDeadlineItem[];
  relevantRecruitments: WorkspaceRecruitmentItem[];
  savedJobs: WorkspaceSavedJobItem[];
  applications: WorkspaceApplicationItem[];
  upcomingExams: WorkspaceExamEventItem[];
  notifications: WorkspaceNotificationItem[];
}

const COPY = {
  en: {
    heading: "Personal Workspace",
    subheading:
      "Your upcoming deadlines, matched recruitments, saved jobs, applications, exams, and alerts.",
    greetingPrefix: "Welcome,",
    switchLang: "ગુજરાતી",
    switchLangAria: "Switch workspace labels to Gujarati",
    profilePromptTitle: "Complete your candidate profile",
    profilePromptDesc:
      "Add your date of birth, category, and education details to unlock accurate eligibility matching.",
    profilePromptAction: "Update profile",
    viewAll: "View all",
    openJobs: "Browse jobs",
    openCalendar: "Open calendar",
    openNotifications: "Notification settings",
    deadlinesTitle: "Upcoming Deadlines",
    deadlinesDesc: "Application closing dates from your saved, applied, and matched jobs.",
    deadlinesEmpty: "No upcoming application deadlines right now.",
    relevantTitle: "Relevant Recruitments",
    relevantDesc: "Open notifications matched against your candidate profile.",
    relevantEmpty: "No matched recruitments found yet. Review all open jobs or update your profile.",
    savedTitle: "Saved Jobs",
    savedDesc: "Quick access to recruitments you bookmarked.",
    savedEmpty: "You have not saved any recruitments yet.",
    appsTitle: "Application Progress",
    appsDesc: "Current stage of recruitments you are tracking.",
    appsEmpty: "No tracked applications yet. Start tracking from any job page.",
    examsTitle: "Upcoming Personal Exams",
    examsDesc: "Scheduled milestones for your tracked and applied recruitments.",
    examsEmpty: "No upcoming exam dates for your tracked recruitments.",
    notifTitle: "Relevant Notifications",
    notifDesc: "Recent alerts for deadlines, admit cards, and results.",
    notifEmpty: "No recent notifications.",
    unread: "Unread",
    eligible: "Eligible",
    needsVerification: "Needs verification",
    closesToday: "Closes today",
    closesTomorrow: "Closes tomorrow",
    daysLeft: "days left",
    closesOn: "Closes",
    vacancies: "posts",
    sourceSaved: "Saved",
    sourceApplied: "Applied",
    sourceEligible: "Matched",
  },
  gu: {
    heading: "વ્યક્તિગત કાર્યસ્થળ",
    subheading:
      "તમારી આવનારી અંતિમ તારીખો, યોગ્ય ભરતીઓ, સાચવેલી નોકરીઓ, અરજીઓ, પરીક્ષાઓ અને સૂચનાઓ.",
    greetingPrefix: "સ્વાગત છે,",
    switchLang: "English",
    switchLangAria: "Switch workspace labels to English",
    profilePromptTitle: "તમારી ઉમેદવાર પ્રોફાઇલ પૂર્ણ કરો",
    profilePromptDesc:
      "ચોક્કસ પાત્રતા ચકાસણી માટે જન્મ તારીખ, કેટેગરી અને શૈક્ષણિક વિગતો ઉમેરો.",
    profilePromptAction: "પ્રોફાઇલ અપડેટ કરો",
    viewAll: "બધું જુઓ",
    openJobs: "ભરતીઓ જુઓ",
    openCalendar: "કેલેન્ડર ખોલો",
    openNotifications: "સૂચના સેટિંગ્સ",
    deadlinesTitle: "આવનારી અંતિમ તારીખો",
    deadlinesDesc: "સાચવેલી, અરજી કરેલી અને યોગ્ય ભરતીઓની અરજી કરવાની છેલ્લી તારીખ.",
    deadlinesEmpty: "હાલમાં કોઈ આવનારી અરજી અંતિમ તારીખ નથી.",
    relevantTitle: "યોગ્ય ભરતીઓ",
    relevantDesc: "તમારી પ્રોફાઇલ મુજબ મેળ ખાતી ચાલુ ભરતીઓ.",
    relevantEmpty: "હજી સુધી કોઈ મેળ ખાતી ભરતી મળી નથી. બધી ભરતીઓ જુઓ અથવા પ્રોફાઇલ અપડેટ કરો.",
    savedTitle: "સાચવેલી નોકરીઓ",
    savedDesc: "તમે બુકમાર્ક કરેલી ભરતીઓની ઝડપી યાદી.",
    savedEmpty: "તમે હજી સુધી કોઈ ભરતી સાચવી નથી.",
    appsTitle: "અરજીની પ્રગતિ",
    appsDesc: "તમે ટ્રેક કરી રહેલી ભરતીઓની વર્તમાન સ્થિતિ.",
    appsEmpty: "હજી સુધી કોઈ અરજી ટ્રેક કરેલી નથી.",
    examsTitle: "આવનારી વ્યક્તિગત પરીક્ષાઓ",
    examsDesc: "ટ્રેક કરેલી અને અરજી કરેલી ભરતીઓની આગામી તારીખો.",
    examsEmpty: "ટ્રેક કરેલી ભરતીઓ માટે કોઈ આગામી પરીક્ષા તારીખ નથી.",
    notifTitle: "સંબંધિત સૂચનાઓ",
    notifDesc: "અંતિમ તારીખ, કોલ લેટર અને પરિણામ અંગેના તાજેતરના અપડેટ્સ.",
    notifEmpty: "તાજેતરની કોઈ સૂચના નથી.",
    unread: "નવી",
    eligible: "પાત્ર",
    needsVerification: "ચકાસણી જરૂરી",
    closesToday: "આજે અંતિમ દિવસ",
    closesTomorrow: "આવતીકાલે અંતિમ દિવસ",
    daysLeft: "દિવસ બાકી",
    closesOn: "છેલ્લી તારીખ",
    vacancies: "જગ્યાઓ",
    sourceSaved: "સાચવેલ",
    sourceApplied: "અરજી કરેલ",
    sourceEligible: "યોગ્ય",
  },
} as const;

const STAGE_LABELS: Record<string, { en: string; gu: string }> = {
  interested: { en: "Interested", gu: "રસ ધરાવે છે" },
  applied: { en: "Applied", gu: "અરજી કરી" },
  fee_paid: { en: "Fee Paid", gu: "ફી ભરી" },
  admit_card_available: { en: "Admit Card", gu: "કોલ લેટર" },
  exam_upcoming: { en: "Exam Upcoming", gu: "પરીક્ષા આગામી" },
  exam_completed: { en: "Exam Completed", gu: "પરીક્ષા પૂર્ણ" },
  awaiting_result: { en: "Awaiting Result", gu: "પરિણામ બાકી" },
  doc_verification: { en: "Doc Verification", gu: "દસ્તાવેજ ચકાસણી" },
  selected: { en: "Selected", gu: "પસંદગી પામેલ" },
  not_selected: { en: "Not Selected", gu: "પસંદ ન થયેલ" },
  withdrawn: { en: "Withdrawn", gu: "પાછી ખેંચેલ" },
};

const EVENT_TYPE_LABELS: Record<string, { en: string; gu: string }> = {
  application_start: { en: "Application Start", gu: "અરજી શરૂ" },
  application_close: { en: "Application Close", gu: "અંતિમ તારીખ" },
  fee_deadline: { en: "Fee Deadline", gu: "ફી અંતિમ તારીખ" },
  admit_card: { en: "Admit Card", gu: "કોલ લેટર" },
  exam: { en: "Exam", gu: "પરીક્ષા" },
  doc_verification: { en: "Doc Verification", gu: "દસ્તાવેજ ચકાસણી" },
  result: { en: "Result", gu: "પરિણામ" },
};

function getStageBadgeVariant(
  stage: string
): "success-light" | "info-light" | "warning-light" | "destructive-light" | "primary-light" | "secondary" {
  switch (stage) {
    case "selected":
      return "success-light";
    case "applied":
    case "fee_paid":
    case "admit_card_available":
      return "primary-light";
    case "exam_upcoming":
    case "doc_verification":
    case "awaiting_result":
      return "info-light";
    case "not_selected":
    case "withdrawn":
      return "destructive-light";
    default:
      return "secondary";
  }
}

function getDeadlineBadgeVariant(
  daysRemaining: number | null
): "destructive-light" | "warning-light" | "primary-light" {
  if (daysRemaining !== null && daysRemaining <= 2) return "destructive-light";
  if (daysRemaining !== null && daysRemaining <= 7) return "warning-light";
  return "primary-light";
}

function SectionHeaderLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-sm px-2 text-xs font-medium text-primary transition-colors hover:bg-hover hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span>{label}</span>
      <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
    </Link>
  );
}

export function PersonalWorkspaceClient({
  userName,
  initialLanguage,
  hasCompleteProfile,
  deadlines,
  relevantRecruitments,
  savedJobs,
  applications,
  upcomingExams,
  notifications,
}: PersonalWorkspaceClientProps) {
  const [lang, setLang] = React.useState<"en" | "gu">(initialLanguage);
  const t = COPY[lang];

  const pickText = (en: string, gu: string) =>
    lang === "gu" && gu.trim().length > 0 ? gu : en;

  const formatDaysBadge = (daysRemaining: number | null, dateIso: string) => {
    if (daysRemaining === 0) return t.closesToday;
    if (daysRemaining === 1) return t.closesTomorrow;
    if (daysRemaining !== null && daysRemaining > 1 && daysRemaining <= 14) {
      return `${daysRemaining} ${t.daysLeft}`;
    }
    return `${t.closesOn} ${formatIstShortDate(dateIso, lang)}`;
  };

  return (
    <main className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {userName ? (
            <p className="text-xs font-medium text-muted-foreground">
              {t.greetingPrefix} {userName}
            </p>
          ) : null}
          <h1 className="type-page-heading text-foreground break-words">
            {t.heading}
          </h1>
          <p className="text-sm text-muted-foreground break-words">
            {t.subheading}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLang((prev) => (prev === "en" ? "gu" : "en"))}
          aria-label={t.switchLangAria}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-hover active:bg-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Languages className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{t.switchLang}</span>
        </button>
      </div>

      {!hasCompleteProfile ? (
        <Alert variant="info">
          <AlertTitle>{t.profilePromptTitle}</AlertTitle>
          <AlertDescription>{t.profilePromptDesc}</AlertDescription>
          <AlertAction>
            <Link
              href="/me/profile"
              className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs font-medium text-primary transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{t.profilePromptAction}</span>
              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </AlertAction>
        </Alert>
      ) : null}

      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Personalized upcoming deadlines */}
        <Frame spacing="sm" className="min-w-0">
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <FrameTitle className="flex items-center gap-2 text-foreground">
                <Clock className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">{t.deadlinesTitle}</span>
              </FrameTitle>
              <FrameDescription className="text-xs">
                {t.deadlinesDesc}
              </FrameDescription>
            </div>
            <SectionHeaderLink href="/jobs" label={t.viewAll} />
          </FrameHeader>
          <FramePanel className="min-w-0">
            {deadlines.length === 0 ? (
              <div className="flex flex-col items-start gap-3 py-2">
                <p className="text-sm text-muted-foreground">{t.deadlinesEmpty}</p>
                <Link
                  href="/jobs"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{t.openJobs}</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="flex min-w-0 flex-col divide-y divide-border">
                {deadlines.map((item) => {
                  const sourceText =
                    item.sourceLabel === "saved"
                      ? t.sourceSaved
                      : item.sourceLabel === "applied"
                        ? t.sourceApplied
                        : t.sourceEligible;
                  return (
                    <li key={item.id} className="min-w-0">
                      <Link
                        href={`/jobs/${item.slug}`}
                        className="flex min-h-11 min-w-0 flex-col gap-1.5 py-2.5 transition-colors hover:bg-hover sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="text-sm font-medium text-foreground break-words">
                            {pickText(item.title, item.titleGu)}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline">{item.authorityShort}</Badge>
                            <Badge variant="secondary">{sourceText}</Badge>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {item.adNumber}
                            </span>
                          </div>
                        </div>
                        <Badge
                          variant={getDeadlineBadgeVariant(item.daysRemaining)}
                          className="shrink-0 self-start tabular-nums sm:self-center"
                        >
                          {formatDaysBadge(item.daysRemaining, item.deadlineIso)}
                        </Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </FramePanel>
        </Frame>

        {/* 2. Relevant recruitments based on profile */}
        <Frame spacing="sm" className="min-w-0">
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <FrameTitle className="flex items-center gap-2 text-foreground">
                <CheckCircle2
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">{t.relevantTitle}</span>
              </FrameTitle>
              <FrameDescription className="text-xs">
                {t.relevantDesc}
              </FrameDescription>
            </div>
            <SectionHeaderLink href="/jobs?eligibility=eligible" label={t.viewAll} />
          </FrameHeader>
          <FramePanel className="min-w-0">
            {relevantRecruitments.length === 0 ? (
              <div className="flex flex-col items-start gap-3 py-2">
                <p className="text-sm text-muted-foreground">{t.relevantEmpty}</p>
                <Link
                  href="/jobs"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{t.openJobs}</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="flex min-w-0 flex-col divide-y divide-border">
                {relevantRecruitments.map((item) => (
                  <li key={item.id} className="min-w-0">
                    <Link
                      href={`/jobs/${item.slug}`}
                      className="flex min-h-11 min-w-0 flex-col gap-1.5 py-2.5 transition-colors hover:bg-hover sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="text-sm font-medium text-foreground break-words">
                          {pickText(item.title, item.titleGu)}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">{item.authorityShort}</Badge>
                          {item.vacanciesTotal !== null ? (
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {item.vacanciesTotal} {t.vacancies}
                            </span>
                          ) : null}
                          {item.deadlineIso ? (
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {t.closesOn}{" "}
                              {formatIstShortDate(item.deadlineIso, lang)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <Badge
                        variant={
                          item.eligibilityStatus === "eligible"
                            ? "success-light"
                            : "warning-light"
                        }
                        className="shrink-0 self-start sm:self-center"
                      >
                        {item.eligibilityStatus === "eligible"
                          ? t.eligible
                          : t.needsVerification}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </FramePanel>
        </Frame>

        {/* 3. Saved jobs quick list */}
        <Frame spacing="sm" className="min-w-0">
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <FrameTitle className="flex items-center gap-2 text-foreground">
                <Bookmark
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">{t.savedTitle}</span>
              </FrameTitle>
              <FrameDescription className="text-xs">
                {t.savedDesc}
              </FrameDescription>
            </div>
            <SectionHeaderLink href="/me/saved" label={t.viewAll} />
          </FrameHeader>
          <FramePanel className="min-w-0">
            {savedJobs.length === 0 ? (
              <div className="flex flex-col items-start gap-3 py-2">
                <p className="text-sm text-muted-foreground">{t.savedEmpty}</p>
                <Link
                  href="/jobs"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{t.openJobs}</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="flex min-w-0 flex-col divide-y divide-border">
                {savedJobs.map((job) => (
                  <li key={job.id} className="min-w-0">
                    <Link
                      href={`/jobs/${job.slug}`}
                      className="flex min-h-11 min-w-0 flex-col gap-1.5 py-2.5 transition-colors hover:bg-hover sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="text-sm font-medium text-foreground break-words">
                          {pickText(job.title, job.titleGu)}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">{job.authorityShort}</Badge>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {job.adNumber}
                          </span>
                        </div>
                      </div>
                      {job.deadlineIso ? (
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                          {formatIstShortDate(job.deadlineIso, lang)}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </FramePanel>
        </Frame>

        {/* 4. Application progress quick list */}
        <Frame spacing="sm" className="min-w-0">
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <FrameTitle className="flex items-center gap-2 text-foreground">
                <FileCheck2
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">{t.appsTitle}</span>
              </FrameTitle>
              <FrameDescription className="text-xs">
                {t.appsDesc}
              </FrameDescription>
            </div>
            <SectionHeaderLink href="/me/applications" label={t.viewAll} />
          </FrameHeader>
          <FramePanel className="min-w-0">
            {applications.length === 0 ? (
              <div className="flex flex-col items-start gap-3 py-2">
                <p className="text-sm text-muted-foreground">{t.appsEmpty}</p>
                <Link
                  href="/jobs"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{t.openJobs}</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="flex min-w-0 flex-col divide-y divide-border">
                {applications.map((app) => {
                  const stageLabel =
                    STAGE_LABELS[app.stage]?.[lang] ?? app.stage;
                  return (
                    <li key={app.id} className="min-w-0">
                      <Link
                        href={`/jobs/${app.recruitmentSlug}`}
                        className="flex min-h-11 min-w-0 flex-col gap-1.5 py-2.5 transition-colors hover:bg-hover sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="text-sm font-medium text-foreground break-words">
                            {pickText(app.title, app.titleGu)}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline">{app.authorityShort}</Badge>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {app.adNumber}
                            </span>
                          </div>
                        </div>
                        <Badge
                          variant={getStageBadgeVariant(app.stage)}
                          className="shrink-0 self-start sm:self-center"
                        >
                          {stageLabel}
                        </Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </FramePanel>
        </Frame>

        {/* 5. Upcoming personal exams */}
        <Frame spacing="sm" className="min-w-0">
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <FrameTitle className="flex items-center gap-2 text-foreground">
                <Calendar
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">{t.examsTitle}</span>
              </FrameTitle>
              <FrameDescription className="text-xs">
                {t.examsDesc}
              </FrameDescription>
            </div>
            <SectionHeaderLink href="/exams/calendar" label={t.viewAll} />
          </FrameHeader>
          <FramePanel className="min-w-0">
            {upcomingExams.length === 0 ? (
              <div className="flex flex-col items-start gap-3 py-2">
                <p className="text-sm text-muted-foreground">{t.examsEmpty}</p>
                <Link
                  href="/exams/calendar"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{t.openCalendar}</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="flex min-w-0 flex-col divide-y divide-border">
                {upcomingExams.map((ev) => {
                  const typeLabel =
                    EVENT_TYPE_LABELS[ev.eventType]?.[lang] ?? ev.eventType;
                  const targetHref = ev.recruitmentSlug
                    ? `/jobs/${ev.recruitmentSlug}`
                    : "/exams/calendar";
                  return (
                    <li key={ev.id} className="min-w-0">
                      <Link
                        href={targetHref}
                        className="flex min-h-11 min-w-0 flex-col gap-1.5 py-2.5 transition-colors hover:bg-hover sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="text-sm font-medium text-foreground break-words">
                            {pickText(ev.title, ev.titleGu)}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline">{ev.authorityShort}</Badge>
                            <Badge variant="info-light">{typeLabel}</Badge>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">
                          {formatIstShortDate(ev.dateIso, lang)}
                          {ev.startTimeIst ? ` · ${ev.startTimeIst}` : ""}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </FramePanel>
        </Frame>

        {/* 6. Relevant notifications */}
        <Frame spacing="sm" className="min-w-0">
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <FrameTitle className="flex items-center gap-2 text-foreground">
                <Bell
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">{t.notifTitle}</span>
              </FrameTitle>
              <FrameDescription className="text-xs">
                {t.notifDesc}
              </FrameDescription>
            </div>
            <SectionHeaderLink href="/me/notifications" label={t.viewAll} />
          </FrameHeader>
          <FramePanel className="min-w-0">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-start gap-3 py-2">
                <p className="text-sm text-muted-foreground">{t.notifEmpty}</p>
                <Link
                  href="/me/notifications"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{t.openNotifications}</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="flex min-w-0 flex-col divide-y divide-border">
                {notifications.map((notif) => {
                  const href = notif.recruitmentSlug
                    ? `/jobs/${notif.recruitmentSlug}`
                    : "/me/notifications";
                  return (
                    <li key={notif.id} className="min-w-0">
                      <Link
                        href={href}
                        className="flex min-h-11 min-w-0 flex-col gap-1.5 py-2.5 transition-colors hover:bg-hover sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="text-sm font-medium text-foreground break-words">
                            {pickText(notif.title, notif.titleGu)}
                          </span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {formatIstShortDate(notif.createdAtIso, lang)}
                          </span>
                        </div>
                        {notif.unread ? (
                          <Badge
                            variant="primary-light"
                            className="shrink-0 self-start sm:self-center"
                          >
                            {t.unread}
                          </Badge>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </FramePanel>
        </Frame>
      </div>
    </main>
  );
}
