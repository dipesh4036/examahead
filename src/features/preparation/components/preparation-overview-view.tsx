"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  Clock,
  ExternalLink,
  FileText,
  History,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Badge } from "@/components/reui/badge";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type {
  ExamHub,
  ExamSyllabus,
  QuestionPaper,
} from "@/features/preparation/types";

function isRedundantOverview(overview: string, title: string): boolean {
  const o = overview.trim().toLowerCase();
  const t = title.trim().toLowerCase();
  if (!o || o === t) return true;
  if (o.startsWith(t) && o.includes("conducted by")) return true;
  if (o.startsWith(t) && (o.endsWith(")") || o.endsWith(")."))) return true;
  return false;
}

export function PreparationOverviewView({
  initialHubs = [],
  initialSyllabi = [],
  initialPapers = [],
  isAuthenticated = false,
}: {
  initialHubs?: ExamHub[];
  initialSyllabi?: ExamSyllabus[];
  initialPapers?: QuestionPaper[];
  isAuthenticated?: boolean;
}) {
  const {
    locale,
    trackedExamIds,
    appliedIds,
    recentResourceIds,
    recordRecentResource,
  } = useDashboard();

  const prioritizedHubs = React.useMemo(() => {
    if (!isAuthenticated) return initialHubs;
    return [...initialHubs].sort((a, b) => {
      const aScore =
        (a.recruitmentId && appliedIds.includes(a.recruitmentId) ? 2 : 0) +
        (a.recruitmentId && trackedExamIds.includes(a.recruitmentId) ? 1 : 0);
      const bScore =
        (b.recruitmentId && appliedIds.includes(b.recruitmentId) ? 2 : 0) +
        (b.recruitmentId && trackedExamIds.includes(b.recruitmentId) ? 1 : 0);
      return bScore - aScore;
    });
  }, [initialHubs, isAuthenticated, appliedIds, trackedExamIds]);

  const recentSyllabi = isAuthenticated
    ? initialSyllabi.filter((s) => recentResourceIds.includes(s.id))
    : [];
  const recentPapers = isAuthenticated
    ? initialPapers.filter((p) => recentResourceIds.includes(p.id))
    : [];

  return (
    <PageContainer lang={locale} className="flex flex-col gap-5">
      <PageHeader
        className="border-b-0 pb-0"
        title={locale === "gu" ? "તૈયારી અને અભ્યાસ સંસાધનો" : "Preparation hub"}
        description={
          isAuthenticated
            ? locale === "gu"
              ? "તમારી અનુસરેલી અને અરજી કરેલી પરીક્ષાઓ મુજબ અભ્યાસક્રમ અને અગાઉના પ્રશ્નપત્રો."
              : "Syllabus breakdowns, official question papers, and exam hubs prioritized by your tracked and applied recruitments."
            : locale === "gu"
              ? "ગુજરાત સરકારી પરીક્ષાઓ માટે સત્તાવાર અભ્યાસક્રમ અને અગાઉના પ્રશ્નપત્રો."
              : "Official Gujarat government examination hubs, syllabi, and previous question papers."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/preparation/syllabus"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              <BookOpen className="size-4" aria-hidden="true" />
              <span>All Syllabi</span>
            </Link>
            <Link
              href="/preparation/papers"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              <FileText className="size-4" aria-hidden="true" />
              <span>Previous Papers</span>
            </Link>
            <Link
              href="/preparation/materials"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              <FileText className="size-4" aria-hidden="true" />
              <span>
                {locale === "gu" ? "અભ્યાસ સામગ્રી" : "Community Materials"}
              </span>
            </Link>
          </div>
        }
      />

      {/* Examinations Section */}
      <section aria-labelledby="prep-followed" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="prep-followed" className="text-base font-semibold text-foreground">
            {isAuthenticated
              ? locale === "gu"
                ? "તમારી પ્રાથમિક પરીક્ષાઓ"
                : "Tracked & Available Examinations"
              : locale === "gu"
                ? "જાહેર પરીક્ષા હબ"
                : "Public Exam Hubs"}
          </h2>
          <Link
            href="/exams"
            className="text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            View all exam hubs
          </Link>
        </div>

        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {prioritizedHubs.length === 0 ? (
            <p className="p-4 text-xs text-muted-foreground">
              No examination hubs published yet.
            </p>
          ) : (
            prioritizedHubs.map((hub) => {
              const title = locale === "gu" ? hub.titleGu : hub.title;
              const overview = locale === "gu" ? hub.overviewGu : hub.overview;
              const showOverview = !isRedundantOverview(overview, title);
              const isApplied =
                isAuthenticated &&
                Boolean(hub.recruitmentId) &&
                appliedIds.includes(hub.recruitmentId);
              const isTracked =
                isAuthenticated &&
                Boolean(hub.recruitmentId) &&
                trackedExamIds.includes(hub.recruitmentId);

              return (
                <div
                  key={hub.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 lg:flex-row lg:items-center lg:gap-5"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">{hub.authorityShort}</Badge>
                      {isApplied ? <Badge variant="success">Applied</Badge> : null}
                      {isTracked ? <Badge variant="teal">Tracked</Badge> : null}
                      {hub.daysRemaining !== null ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground tabular-nums">
                          <Clock className="size-3.5 text-primary" aria-hidden="true" />
                          <span>{hub.daysRemaining}d remaining</span>
                        </span>
                      ) : null}
                    </div>
                    <Link
                      href={`/exams/${hub.slug}`}
                      className={cn(
                        "text-base font-semibold text-foreground hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm",
                        locale === "gu" ? "leading-[1.7]" : "leading-snug",
                      )}
                    >
                      {title}
                    </Link>
                    {showOverview ? (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {overview}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        {hub.authorityFull}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {hub.syllabusSlug ? (
                      <Link
                        href={`/preparation/syllabus/${hub.syllabusSlug}`}
                        onClick={() =>
                          isAuthenticated && recordRecentResource(hub.syllabusSlug)
                        }
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
                      >
                        <BookOpen className="size-3.5" aria-hidden="true" />
                        <span>Syllabus</span>
                      </Link>
                    ) : null}
                    <Link
                      href={`/exams/${hub.slug}`}
                      className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
                    >
                      Open Exam Hub
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Recently Accessed + Official Question Papers */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section
          aria-labelledby="prep-recent"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-6"
        >
          <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
            <History className="size-4 text-primary" aria-hidden="true" />
            <h2 id="prep-recent" className="text-base font-semibold text-foreground">
              {isAuthenticated
                ? "Recently Accessed (This Session)"
                : "Personal Study Tracking"}
            </h2>
          </div>

          {!isAuthenticated ? (
            <div className="flex flex-col items-start gap-2.5 py-2 text-xs text-muted-foreground">
              <p>
                Sign in to save topic completion progress across sessions and view resources opened during your session.
              </p>
              <Link
                href="/login?callbackUrl=%2Fpreparation"
                className="font-semibold text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
              >
                Sign in with Google
              </Link>
            </div>
          ) : recentSyllabi.length === 0 && recentPapers.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">
              Resources you open during this session from the Syllabus or Papers library will appear here.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-border-subtle">
              {recentSyllabi.map((syl) => (
                <Link
                  key={syl.id}
                  href={`/preparation/syllabus/${syl.slug}`}
                  className="flex items-center justify-between gap-2 py-3 text-sm hover:underline first:pt-1"
                >
                  <span className="font-medium text-foreground">
                    {locale === "gu" ? syl.examTitleGu : syl.examTitle} (Syllabus)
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
          )}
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
              Official Question Papers
            </h2>
            <Link
              href="/preparation/papers"
              className="text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              Browse all papers
            </Link>
          </div>

          <div className="flex flex-col divide-y divide-border-subtle">
            {initialPapers.length === 0 ? (
              <p className="py-3 text-xs text-muted-foreground">
                No previous question papers published in the database yet.
              </p>
            ) : (
              initialPapers.slice(0, 4).map((pap) => (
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
                    onClick={() => isAuthenticated && recordRecentResource(pap.id)}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                  >
                    <span>Official PDF</span>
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
