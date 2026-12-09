"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock,
  ExternalLink,
  FileText,
  History,
} from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Badge } from "@/components/ui/badge";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type {
  ExamHub,
  ExamSyllabus,
  QuestionPaper,
} from "@/features/preparation/types";

export function PreparationOverviewView({
  initialHubs = [],
  initialSyllabi = [],
  initialPapers = [],
}: {
  initialHubs?: ExamHub[];
  initialSyllabi?: ExamSyllabus[];
  initialPapers?: QuestionPaper[];
}) {
  const {
    locale,
    trackedExamIds,
    appliedIds,
    recentResourceIds,
    recordRecentResource,
  } = useDashboard();

  const prioritizedHubs = React.useMemo(() => {
    return [...initialHubs].sort((a, b) => {
      const aScore =
        (appliedIds.includes(a.recruitmentId) ? 2 : 0) +
        (trackedExamIds.includes(a.recruitmentId) ? 1 : 0);
      const bScore =
        (appliedIds.includes(b.recruitmentId) ? 2 : 0) +
        (trackedExamIds.includes(b.recruitmentId) ? 1 : 0);
      return bScore - aScore;
    });
  }, [initialHubs, appliedIds, trackedExamIds]);

  const recentSyllabi = initialSyllabi.filter((s) =>
    recentResourceIds.includes(s.id)
  );
  const recentPapers = initialPapers.filter((p) =>
    recentResourceIds.includes(p.id)
  );

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "તૈયારી અને અભ્યાસ સંસાધનો" : "Preparation Hub"}
        description={
          locale === "gu"
            ? "તમારી અનુસરેલી અને અરજી કરેલી પરીક્ષાઓ મુજબ અભ્યાસક્રમ અને અગાઉના પ્રશ્નપત્રો."
            : "Syllabus breakdowns, official question papers, and exam hubs prioritized by your tracked and applied recruitments."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/preparation/syllabus"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              <BookOpen className="size-4" aria-hidden="true" />
              <span>All Syllabi</span>
            </Link>
            <Link
              href="/preparation/papers"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              <FileText className="size-4" aria-hidden="true" />
              <span>Previous Papers</span>
            </Link>
          </div>
        }
      />

      {/* Prioritized Followed & Upcoming Examinations */}
      <section aria-labelledby="prep-followed" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 id="prep-followed" className="text-base font-semibold text-foreground">
            {locale === "gu"
              ? "તમારી પ્રાથમિક પરીક્ષાઓ"
              : "Prioritized & Followed Examinations"}
          </h2>
          <Link
            href="/exams"
            className="text-xs font-medium text-brass-text hover:underline"
          >
            View all exam hubs
          </Link>
        </div>

        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {prioritizedHubs.map((hub) => {
            const isApplied = appliedIds.includes(hub.recruitmentId);
            const isTracked = trackedExamIds.includes(hub.recruitmentId);
            return (
              <div
                key={hub.id}
                className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
              >
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{hub.authorityShort}</Badge>
                    {isApplied ? <Badge variant="success">Applied</Badge> : null}
                    {isTracked ? <Badge variant="brass">Tracked</Badge> : null}
                    {hub.daysRemaining !== null ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-foreground tabular-nums">
                        <Clock className="size-3.5 text-primary" aria-hidden="true" />
                        <span>{hub.daysRemaining}d remaining</span>
                      </span>
                    ) : null}
                  </div>
                  <Link
                    href={`/exams/${hub.slug}`}
                    className="text-base font-semibold text-foreground hover:text-primary hover:underline"
                  >
                    {locale === "gu" ? hub.titleGu : hub.title}
                  </Link>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {locale === "gu" ? hub.overviewGu : hub.overview}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link
                    href={`/preparation/syllabus/${hub.syllabusSlug}`}
                    onClick={() => recordRecentResource(hub.syllabusSlug)}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary"
                  >
                    <BookOpen className="size-3.5" aria-hidden="true" />
                    <span>Syllabus</span>
                  </Link>
                  <Link
                    href={`/exams/${hub.slug}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                  >
                    <span>Exam Hub</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recently Accessed + Recommended Resources */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="prep-recent"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-6"
        >
          <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
            <History className="size-4 text-primary" aria-hidden="true" />
            <h2 id="prep-recent" className="text-base font-semibold text-foreground">
              Recently Accessed Resources
            </h2>
          </div>

          <div className="flex flex-col divide-y divide-border-subtle">
            {recentSyllabi.map((syl) => (
              <Link
                key={syl.id}
                href={`/preparation/syllabus/${syl.slug}`}
                className="flex items-center justify-between gap-2 py-3 text-sm hover:underline first:pt-1"
              >
                <span className="font-medium text-foreground">
                  {locale === "gu" ? syl.examTitleGu : syl.examTitle} — Syllabus
                </span>
                <Badge variant="neutral">{syl.authorityShort}</Badge>
              </Link>
            ))}
            {recentPapers.map((pap) => (
              <a
                key={pap.id}
                href={pap.officialPaperUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 py-3 text-sm hover:underline last:pb-1"
              >
                <span className="font-medium text-foreground">
                  {pap.examName} ({pap.year})
                </span>
                <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="prep-recommended"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-6"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h2
              id="prep-recommended"
              className="text-base font-semibold text-foreground"
            >
              Recommended Official Resources
            </h2>
            <Link
              href="/preparation/papers"
              className="text-xs font-medium text-brass-text hover:underline"
            >
              Browse papers
            </Link>
          </div>

          <div className="flex flex-col divide-y divide-border-subtle">
            {initialPapers.length === 0 ? (
              <p className="py-3 text-xs text-muted-foreground">
                No previous question papers published in the database yet.
              </p>
            ) : (
              initialPapers.slice(0, 3).map((pap) => (
              <div
                key={pap.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium text-foreground">
                    {locale === "gu" ? pap.examNameGu : pap.examName}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {pap.authorityShort} · {pap.year} · {pap.stage}
                  </span>
                </div>
                <a
                  href={pap.officialPaperUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordRecentResource(pap.id)}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brass-text hover:underline"
                >
                  <span>Portal</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </div>
              ))
            )}
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
