"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer } from "@/components/layout/primitives";
import {
  RecruitmentTimeline,
  type TimelineEvent,
} from "@/components/shared/recruitment-timeline";
import {
  EligibilityBadge,
  RecruitmentStatusBadge,
} from "@/components/shared/status-badges";
import { Badge } from "@/components/reui/badge";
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
import type { Recruitment } from "@/features/jobs/types";
import type {
  ExamHub,
  ExamSyllabus,
  QuestionPaper,
} from "@/features/preparation/types";
import type { RecruitmentUpdate } from "@/features/updates/types";

export function ExamHubView({
  hub,
  recruitment = null,
  syllabus = null,
  papers = [],
  updates = [],
  isAuthenticated = false,
}: {
  hub: ExamHub;
  recruitment?: Recruitment | null;
  syllabus?: ExamSyllabus | null;
  papers?: QuestionPaper[];
  updates?: RecruitmentUpdate[];
  isAuthenticated?: boolean;
}) {
  const { locale, trackedExamIds, toggleTrackedExam } = useDashboard();
  const canTrack = isAuthenticated && Boolean(hub.recruitmentId);
  const isTracked = canTrack && trackedExamIds.includes(hub.recruitmentId);

  const timelineEvents: TimelineEvent[] = updates.map((u) => ({
    id: u.id,
    date: u.publishedLabel,
    title: locale === "gu" ? u.titleGu : u.title,
    detail: locale === "gu" ? u.shortDescriptionGu : u.shortDescription,
    kind: u.category === "corrigendum" ? "revised" : "completed",
  }));

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/exams"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to all exams</span>
          </Link>
          {hub.daysRemaining !== null ? (
            <Badge variant="teal">{hub.daysRemaining}d to exam</Badge>
          ) : null}
        </div>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{hub.authorityShort}</Badge>
              {recruitment ? (
                <>
                  <RecruitmentStatusBadge status={recruitment.status} />
                  <EligibilityBadge state={recruitment.eligibility.overallStatus} />
                </>
              ) : null}
            </div>
            <h1
              className={cn(
                "text-2xl font-semibold tracking-[-0.02em] text-foreground md:text-[28px]",
                locale === "gu" ? "leading-[1.65]" : "leading-[1.25]",
              )}
            >
              {locale === "gu" ? hub.titleGu : hub.title}
            </h1>
            <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
              {hub.authorityFull}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href={`/preparation/materials?examId=${encodeURIComponent(hub.id)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BookOpen className="size-4" aria-hidden="true" />
              <span>{locale === "gu" ? "અભ્યાસ સામગ્રી" : "Study Materials"}</span>
            </Link>
            {canTrack ? (
              <Button
                type="button"
                variant={isTracked ? "secondary" : "outline"}
                size="sm"
                aria-pressed={isTracked}
                onClick={() => toggleTrackedExam(hub.recruitmentId)}
              >
                <Bookmark
                  className={cn("size-4", isTracked && "fill-primary text-primary")}
                  aria-hidden="true"
                />
                <span>{isTracked ? "Tracked" : "Track Exam"}</span>
              </Button>
            ) : null}
            {recruitment ? (
              <Link
                href={`/jobs/${recruitment.slug}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>Recruitment Details</span>
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      {/* Overview, Eligibility & Important Dates */}
      {recruitment ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-6">
            <h2 className="text-base font-semibold text-foreground">
              Eligibility &amp; Vacancies
            </h2>
            <p className="text-sm text-muted-foreground">
              {locale === "gu"
                ? recruitment.eligibility.educationSummaryGu
                : recruitment.eligibility.educationSummary}
            </p>
            <dl className="grid grid-cols-2 gap-3 border-t border-border-subtle pt-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Vacancies</dt>
                <dd className="font-mono text-sm font-semibold tabular-nums">
                  {recruitment.vacancies.total !== null
                    ? recruitment.vacancies.total.toLocaleString("en-IN")
                    : "Not published"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Age limit</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {recruitment.eligibility.ageMin !== null &&
                  recruitment.eligibility.ageMaxGeneral !== null
                    ? `${recruitment.eligibility.ageMin}–${recruitment.eligibility.ageMaxGeneral} yrs`
                    : recruitment.eligibility.ageMaxGeneral !== null
                      ? `Up to ${recruitment.eligibility.ageMaxGeneral} yrs`
                      : "Not announced"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-6">
            <h2 className="text-base font-semibold text-foreground">
              Important Dates (IST)
            </h2>
            <dl className="flex flex-col gap-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Application deadline</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {recruitment.dates.applicationDeadline.label ?? "Not announced"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Admit card</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {recruitment.dates.admitCardDate.label ?? "Not announced"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Examination date</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {recruitment.dates.examDate.label ?? "Not announced"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Result date</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {recruitment.dates.resultDate.label ?? "Not announced"}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}

      {/* Exam Pattern & Syllabus Link */}
      {recruitment ? (
        <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">
              Examination Pattern &amp; Syllabus
            </h2>
            {syllabus ? (
              <Link
                href={`/preparation/syllabus/${syllabus.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <BookOpen className="size-3.5" aria-hidden="true" />
                <span>Open Full Syllabus &amp; Topic Tracker</span>
              </Link>
            ) : null}
          </div>

          {recruitment.examPattern.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Exam pattern details have not been extracted from the official notification yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stage</TableHead>
                  <TableHead>Papers / Subjects</TableHead>
                  <TableHead>Marks</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Negative Marking</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recruitment.examPattern.map((p) => (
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
          )}
        </section>
      ) : null}

      {/* Previous Papers & Historical Cut-offs */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">
              Previous Papers
            </h2>
            <Link
              href="/preparation/papers"
              className="text-xs font-medium text-link hover:underline"
            >
              All papers
            </Link>
          </div>
          {papers.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No archived paper links recorded yet.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-border-subtle">
              {papers.map((pap) => (
                <div
                  key={pap.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {pap.examName} ({pap.year})
                    </p>
                    <p className="text-muted-foreground">
                      {pap.stage} · Key: {pap.answerKeyStatus}
                    </p>
                  </div>
                  <a
                    href={pap.officialPaperUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-link hover:underline"
                  >
                    <span>Portal</span>
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-6">
          <h2 className="text-base font-semibold text-foreground">
            Historical Cut-offs (Verified Only)
          </h2>
          {hub.historicalCutoffs.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Verified historical cut-off data is not available for this examination.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {hub.historicalCutoffs.map((c) => (
                <div
                  key={`${c.year}-${c.stage}`}
                  className="rounded-md border border-border-subtle bg-background p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {c.year} — {c.stage}
                    </span>
                    <Badge variant={c.verified ? "success" : "neutral"}>
                      {c.verified ? "Verified" : "Unavailable"}
                    </Badge>
                  </div>
                  {c.verified ? (
                    <p className="mt-1.5 font-mono text-foreground tabular-nums">
                      Gen: {c.generalMarks ?? "—"} · EWS: {c.ewsMarks ?? "—"} · SEBC:{" "}
                      {c.sebcMarks ?? "—"} · SC: {c.scMarks ?? "—"} · ST:{" "}
                      {c.stMarks ?? "—"}
                    </p>
                  ) : null}
                  <p className="mt-1 text-muted-foreground">{c.sourceNote}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Updates & Recruitment Lifecycle Timeline */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-6">
          <h2 className="text-base font-semibold text-foreground">
            Admit Cards, Results, Keys &amp; Corrigendum
          </h2>
          {updates.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No updates recorded for this examination yet.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-border-subtle">
              {updates.map((u) => (
                <Link
                  key={u.id}
                  href={`/updates/${u.slug}`}
                  className="flex items-start justify-between gap-3 py-2.5 text-xs hover:underline"
                >
                  <div>
                    <Badge variant="info" className="mb-1">
                      {locale === "gu" ? u.typeLabelGu : u.typeLabel}
                    </Badge>
                    <p className="font-medium text-foreground">
                      {locale === "gu" ? u.titleGu : u.title}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                    {u.publishedLabel}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-6">
          <h2 className="text-base font-semibold text-foreground">
            Recruitment Lifecycle
          </h2>
          <RecruitmentTimeline events={timelineEvents} />
        </section>
      </div>
    </PageContainer>
  );
}
