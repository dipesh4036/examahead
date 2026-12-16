"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Share2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer } from "@/components/layout/primitives";
import { DocumentLink } from "@/components/shared/document-link";
import {
  RecruitmentTimeline,
  type TimelineEvent,
} from "@/components/shared/recruitment-timeline";
import {
  DataTrustBadge,
  EligibilityBadge,
  RecruitmentStatusBadge,
} from "@/components/shared/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import {
  getOfficialActionLabel,
  StickyApplySummary,
} from "@/features/jobs/components/sticky-apply-summary";
import type { DatedMilestone, Recruitment } from "@/features/jobs/types";

const SECTION_LINKS = [
  { id: "overview", label: "Overview" },
  { id: "eligibility", label: "Eligibility" },
  { id: "vacancies", label: "Vacancies" },
  { id: "dates", label: "Important Dates" },
  { id: "salary-fees", label: "Salary & Fees" },
  { id: "selection", label: "Selection Process" },
  { id: "preparation", label: "Preparation" },
  { id: "documents", label: "Documents" },
  { id: "timeline", label: "Timeline" },
] as const;

function CertaintyBadge({ milestone }: { milestone: DatedMilestone }) {
  if (milestone.certainty === "confirmed") {
    return <Badge variant="success">Confirmed</Badge>;
  }
  if (milestone.certainty === "tentative") {
    return <Badge variant="warning">Tentative</Badge>;
  }
  return <Badge variant="neutral">Not announced</Badge>;
}

export function JobDetailsView({
  job,
  isAuthenticated = false,
}: {
  job: Recruitment;
  isAuthenticated?: boolean;
}) {
  const {
    locale,
    bookmarkedIds,
    toggleBookmark,
    appliedIds,
    toggleApplied,
  } = useDashboard();
  const router = useRouter();
  const [sharedCopied, setSharedCopied] = React.useState(false);

  const isBookmarked = isAuthenticated && bookmarkedIds.includes(job.id);
  const isApplied = isAuthenticated && appliedIds.includes(job.id);

  const handleProtectedAction = (action: () => void) => {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/jobs/${job.slug}`)}`);
      return;
    }
    action();
  };

  const officialActionLabel = getOfficialActionLabel(job, locale);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 1800);
    } catch {
      setSharedCopied(false);
    }
  };

  const timelineEvents: TimelineEvent[] = [
    ...job.updates.map((u) => ({
      id: u.id,
      date: u.date,
      title: locale === "gu" ? u.titleGu : u.title,
      detail: u.pdfPageRef ? `Source evidence: ${u.pdfPageRef}` : job.authority,
      kind: (u.type === "Corrigendum" ? "revised" : "completed") as TimelineEvent["kind"],
    })),
    {
      id: "tl-exam",
      date: job.dates.examDate.label ?? "To be announced",
      title: "Examination Stage",
      detail:
        job.dates.examDate.certainty === "unannounced"
          ? "Official examination date has not been published yet."
          : "Refer to official board call letter schedule.",
      kind: "upcoming",
    },
  ];

  const dateRows: { label: string; milestone: DatedMilestone }[] = [
    { label: "Application start", milestone: job.dates.applicationStart },
    { label: "Application deadline", milestone: job.dates.applicationDeadline },
    { label: "Fee payment deadline", milestone: job.dates.feeDeadline },
    { label: "Admit card date", milestone: job.dates.admitCardDate },
    { label: "Examination date", milestone: job.dates.examDate },
    { label: "Result date", milestone: job.dates.resultDate },
  ];

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6 pb-24 md:pb-8">
      {/* Back & Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to all jobs</span>
          </Link>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {job.adNumber}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{job.authorityShort}</Badge>
              <RecruitmentStatusBadge status={job.status} />
              <DataTrustBadge state={job.verificationStatus === "verified" ? "verified" : "extracted"} />
            </div>
            <h1
              className={cn(
                "text-2xl font-semibold tracking-[-0.02em] text-foreground md:text-[28px]",
                locale === "gu" ? "leading-[1.65]" : "leading-[1.25]",
              )}
            >
              {locale === "gu" ? job.titleGu : job.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {job.authority} · {locale === "gu" ? job.departmentGu : job.department}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 sm:min-h-8"
              aria-pressed={isAuthenticated ? isBookmarked : undefined}
              onClick={() => handleProtectedAction(() => toggleBookmark(job.id))}
            >
              <Bookmark
                className={cn("size-4", isBookmarked && "fill-primary text-primary")}
                aria-hidden="true"
              />
              <span>
                {isAuthenticated
                  ? isBookmarked
                    ? "Saved"
                    : "Save"
                  : "Sign in to save"}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 sm:min-h-8"
              onClick={handleShare}
            >
              <Share2 className="size-4" aria-hidden="true" />
              <span>{sharedCopied ? "Link copied" : "Share"}</span>
            </Button>

            <a
              href={job.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9",
                job.status === "closed"
                  ? "bg-secondary text-secondary-foreground hover:bg-muted"
                  : "bg-primary text-primary-foreground hover:bg-primary-hover",
              )}
            >
              <span>{officialActionLabel}</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Quick Overview Strip */}
        <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-card p-4 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <dt className="text-muted-foreground">Total vacancies</dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
              {job.vacancies.total !== null
                ? job.vacancies.total.toLocaleString("en-IN")
                : "Not published"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Salary</dt>
            <dd className="mt-0.5 font-mono font-medium text-foreground tabular-nums">
              {job.salary.displayLabel}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Age limit</dt>
            <dd className="mt-0.5 font-mono font-medium text-foreground tabular-nums">
              {job.eligibility.ageMin !== null && job.eligibility.ageMaxGeneral !== null
                ? `${job.eligibility.ageMin}–${job.eligibility.ageMaxGeneral} yrs`
                : job.eligibility.ageMaxGeneral !== null
                  ? `Up to ${job.eligibility.ageMaxGeneral} yrs`
                  : "Not announced"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Qualification</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {locale === "gu" ? job.qualificationShortGu : job.qualificationShort}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Fee (General)</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {job.fees.generalFee}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Last date</dt>
            <dd className="mt-0.5 font-mono font-semibold text-foreground tabular-nums">
              {job.dates.applicationDeadline.label ?? "Not announced"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Section Jump Navigation */}
      <nav
        aria-label="Job detail sections"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        {SECTION_LINKS.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="shrink-0 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {sec.label}
          </a>
        ))}
      </nav>

      {/* Main Content + Sticky Right Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Overview */}
          <section
            id="overview"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
          >
            <h2 className="text-base font-semibold text-foreground">Overview</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {locale === "gu" ? job.descriptionGu : job.description}
            </p>
            <dl className="grid grid-cols-1 gap-4 border-t border-border-subtle pt-3 text-xs sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-muted-foreground">Department</dt>
                <dd className="font-medium text-foreground">
                  {locale === "gu" ? job.departmentGu : job.department}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted-foreground">Employment type &amp; Class</dt>
                <dd className="font-medium text-foreground capitalize">
                  {job.employmentType ?? "Not specified"}
                  {job.jobClass !== null ? ` · Class ${job.jobClass}` : ""}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted-foreground">Primary source</dt>
                <dd className="mt-0.5 min-w-0">
                  <a
                    href={job.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all font-mono text-xs text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                  >
                    {job.sourceUrl}
                  </a>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted-foreground">PDF evidence &amp; Published date</dt>
                <dd className="mt-0.5 font-mono text-foreground">
                  {job.pdfPageEvidence ?? "Not recorded"}
                  {job.publishedIso ? ` · Published ${job.publishedIso}` : ""}
                </dd>
              </div>
            </dl>
          </section>

          {/* Eligibility */}
          <section
            id="eligibility"
            className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Eligibility Breakdown
                </h2>
                <p className="text-xs text-muted-foreground">
                  Informational check against your profile; never inferred from missing fields.
                </p>
              </div>
              <EligibilityBadge state={job.eligibility.overallStatus} />
            </div>

            <div className="flex flex-col divide-y divide-border-subtle rounded-md border border-border-subtle bg-background px-4">
              {job.eligibility.checks.map((chk) => (
                <div
                  key={chk.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-start"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {locale === "gu" ? chk.criterionGu : chk.criterion}
                      </span>
                      {chk.pdfPageRef ? (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {chk.pdfPageRef}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Required: {locale === "gu" ? chk.requirementGu : chk.requirement}
                    </p>
                    <p className="text-xs text-foreground">
                      {locale === "gu" ? chk.reasonGu : chk.reason}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <EligibilityBadge state={chk.status} />
                  </div>
                </div>
              ))}
            </div>

            <dl className="grid grid-cols-1 gap-3 border-t border-border-subtle pt-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Education</dt>
                <dd className="font-medium text-foreground">
                  {locale === "gu"
                    ? job.eligibility.educationSummaryGu
                    : job.eligibility.educationSummary}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Age relaxation</dt>
                <dd className="font-medium text-foreground">
                  {locale === "gu"
                    ? job.eligibility.ageRelaxationNoteGu
                    : job.eligibility.ageRelaxationNote}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Experience</dt>
                <dd className="font-medium text-foreground">
                  {job.eligibility.experienceRequired ?? "None required"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Computer &amp; Language</dt>
                <dd className="font-medium text-foreground">
                  {job.eligibility.computerLanguageReq ?? "As per state norms"}
                </dd>
              </div>
              {job.eligibility.physicalMedicalReq ? (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Physical &amp; Medical</dt>
                  <dd className="font-medium text-foreground">
                    {job.eligibility.physicalMedicalReq}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          {/* Vacancies */}
          <section
            id="vacancies"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
          >
            <h2 className="text-base font-semibold text-foreground">
              Category-wise Vacancies
            </h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>General</TableHead>
                  <TableHead>EWS</TableHead>
                  <TableHead>SEBC</TableHead>
                  <TableHead>SC</TableHead>
                  <TableHead>ST</TableHead>
                  <TableHead>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono tabular-nums">
                    {job.vacancies.general ?? "—"}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {job.vacancies.ews ?? "—"}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {job.vacancies.sebc ?? "—"}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {job.vacancies.sc ?? "—"}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {job.vacancies.st ?? "—"}
                  </TableCell>
                  <TableCell className="font-mono font-semibold tabular-nums">
                    {job.vacancies.total !== null
                      ? job.vacancies.total.toLocaleString("en-IN")
                      : "—"}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <div className="flex flex-col gap-1 text-xs text-muted-foreground">
              {job.vacancies.womenReservationNote ? (
                <p>Women reservation: {job.vacancies.womenReservationNote}</p>
              ) : null}
              {job.vacancies.pwdReservationNote ? (
                <p>PwD reservation: {job.vacancies.pwdReservationNote}</p>
              ) : null}
              {job.vacancies.exServicemenNote ? (
                <p>Ex-servicemen: {job.vacancies.exServicemenNote}</p>
              ) : null}
            </div>
          </section>

          {/* Important Dates */}
          <section
            id="dates"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
          >
            <h2 className="text-base font-semibold text-foreground">
              Important Dates (Asia/Kolkata)
            </h2>
            <div className="flex flex-col divide-y divide-border-subtle">
              {dateRows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <span className="text-muted-foreground">{row.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                      {row.milestone.label ?? "Not announced"}
                    </span>
                    <CertaintyBadge milestone={row.milestone} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Salary & Fees */}
          <section
            id="salary-fees"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
          >
            <h2 className="text-base font-semibold text-foreground">
              Salary &amp; Application Fees
            </h2>
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Fixed salary period</dt>
                <dd className="font-medium text-foreground">
                  {job.salary.fixedPayPeriod ?? "Direct regular pay scale"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Regular pay scale</dt>
                <dd className="font-medium text-foreground">
                  {job.salary.regularPayScale ?? "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">General category fee</dt>
                <dd className="font-medium text-foreground">{job.fees.generalFee}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Reserved / Exempted fee</dt>
                <dd className="font-medium text-foreground">{job.fees.reservedFee}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Refund policy</dt>
                <dd className="font-medium text-foreground">{job.fees.refundPolicy}</dd>
              </div>
            </dl>
          </section>

          {/* Selection Process */}
          <section
            id="selection"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
          >
            <h2 className="text-base font-semibold text-foreground">
              Selection Process &amp; Exam Pattern
            </h2>
            {job.selectionStages.length === 0 && job.examPattern.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Detailed selection stages and exam pattern have not been extracted from the official notification yet. Refer to the{" "}
                <a href="#documents" className="text-link underline underline-offset-4 hover:text-primary">
                  official documents below
                </a>
                .
              </p>
            ) : (
              <>
                {job.selectionStages.length > 0 ? (
                  <ol className="flex list-inside list-decimal flex-col gap-1 text-sm text-foreground">
                    {job.selectionStages.map((stage) => (
                      <li key={stage}>{stage}</li>
                    ))}
                  </ol>
                ) : null}
                {job.examPattern.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Stage</TableHead>
                        <TableHead>Paper / Subjects</TableHead>
                        <TableHead>Marks</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Negative Marking</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {job.examPattern.map((p) => (
                        <TableRow key={p.stageName}>
                          <TableCell className="font-medium">{p.stageName}</TableCell>
                          <TableCell>{p.paperTitle}</TableCell>
                          <TableCell className="font-mono tabular-nums">
                            {p.totalMarks ?? "—"}
                          </TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">
                            {p.duration ?? "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {p.negativeMarking ?? "None"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : null}
              </>
            )}
          </section>

          {/* Preparation */}
          <section
            id="preparation"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
          >
            <h2 className="text-base font-semibold text-foreground">
              Preparation &amp; Syllabus
            </h2>
            {job.syllabusTopics.length > 0 ? (
              <ul className="flex list-inside list-disc flex-col gap-1 text-sm text-muted-foreground">
                {job.syllabusTopics.map((topic) => (
                  <li key={topic}>{topic}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">
                Official syllabus topics are not yet attached to this notice.{" "}
                <Link href="/preparation/syllabus" className="text-link underline underline-offset-4 hover:text-primary">
                  Browse official syllabi
                </Link>{" "}
                or{" "}
                <Link href="/preparation/papers" className="text-link underline underline-offset-4 hover:text-primary">
                  previous question papers
                </Link>
                .
              </p>
            )}
            {job.pyqReference ? (
              <div className="flex items-center justify-between gap-2 rounded-md border border-border-subtle bg-background p-3 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-foreground">
                  <BookOpen className="size-4 text-primary" aria-hidden="true" />
                  <span>{job.pyqReference}</span>
                </span>
                <Link
                  href="/preparation"
                  className="font-medium text-brass-text hover:underline"
                >
                  Open prep library
                </Link>
              </div>
            ) : null}
          </section>

          {/* Documents */}
          <section
            id="documents"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
          >
            <h2 className="text-base font-semibold text-foreground">
              Official Documents &amp; Checklist
            </h2>
            {job.documents.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {job.documents.map((doc) => (
                  <DocumentLink
                    key={doc.id}
                    title={locale === "gu" ? doc.titleGu : doc.title}
                    authority={doc.authority}
                    publishedDate={doc.publishedDate ?? undefined}
                    pageRef={doc.pageRef ?? undefined}
                    href={doc.url}
                  />
                ))}
              </div>
            ) : (
              <DocumentLink
                title={locale === "gu" ? job.titleGu : job.title}
                authority={job.authorityShort}
                publishedDate={job.publishedIso || undefined}
                pageRef={job.pdfPageEvidence ?? undefined}
                href={job.sourceUrl}
              />
            )}
            {job.requiredChecklist.length > 0 ? (
              <div className="border-t border-border-subtle pt-3">
                <p className="mb-2 text-xs font-semibold text-foreground">
                  Required document checklist
                </p>
                <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                  {job.requiredChecklist.map((item) => (
                    <li key={item} className="inline-flex items-center gap-2">
                      <CheckCircle2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          {/* Recruitment Timeline */}
          <section
            id="timeline"
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
          >
            <h2 className="text-base font-semibold text-foreground">
              Recruitment Timeline
            </h2>
            <RecruitmentTimeline events={timelineEvents} />
          </section>
        </div>

        <StickyApplySummary
          job={job}
          locale={locale}
          bookmarked={isBookmarked}
          applied={isApplied}
          isAuthenticated={isAuthenticated}
          onToggleBookmark={() => handleProtectedAction(() => toggleBookmark(job.id))}
          onToggleApplied={() => handleProtectedAction(() => toggleApplied(job.id))}
        />
      </div>
    </PageContainer>
  );
}
