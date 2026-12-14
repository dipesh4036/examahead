"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { FollowedExamItem } from "@/features/dashboard/types";

export function PreparationOverview({
  exams = [],
  hasTrackedExams = false,
}: {
  exams?: FollowedExamItem[];
  hasTrackedExams?: boolean;
}) {
  const { locale } = useDashboard();

  return (
    <section
      id="preparation-overview"
      aria-labelledby="prep-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3.5">
        <div>
          <h2 id="prep-heading" className="text-base font-semibold text-foreground">
            {hasTrackedExams
              ? locale === "gu"
                ? "ટ્રેક કરેલ પરીક્ષાઓ"
                : "Tracked Exams"
              : locale === "gu"
                ? "ઉપલબ્ધ પરીક્ષા હબ"
                : "Available Exam Hubs"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "અભ્યાસક્રમ અને અગાઉના પ્રશ્નપત્રો"
              : "Direct links to syllabus and official question papers"}
          </p>
        </div>
        <Link
          href="/preparation"
          className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-link hover:underline"
        >
          <span>{locale === "gu" ? "તૈયારી" : "Prep hub"}</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="flex flex-col divide-y divide-border-subtle">
        {exams.length === 0 ? (
          <p className="py-3 text-xs text-muted-foreground">
            {locale === "gu"
              ? "હાલમાં કોઈ પરીક્ષા હબ ઉપલબ્ધ નથી."
              : "No exam hubs available yet. Visit Exams to browse resources."}
          </p>
        ) : (
          exams.map((exam) => (
            <div
              key={exam.id}
              className="flex flex-col justify-between gap-3 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brass">{exam.authority}</Badge>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {(locale === "gu" ? exam.nextMilestoneGu : exam.nextMilestone) ??
                      (locale === "gu" ? "તારીખ જાહેર નથી" : "Date not announced")}
                  </span>
                </div>
                <Link
                  href={`/exams/${exam.slug}`}
                  className="text-sm font-semibold text-foreground hover:text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {locale === "gu" ? exam.nameGu : exam.name}
                </Link>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                  href="/preparation/syllabus"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-control-border/60 bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <BookOpen className="size-3.5" aria-hidden="true" />
                  <span>{locale === "gu" ? "અભ્યાસક્રમ" : "Syllabus"}</span>
                </Link>
                <Link
                  href="/preparation/papers"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-control-border/60 bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <FileText className="size-3.5" aria-hidden="true" />
                  <span>{locale === "gu" ? "પેપરો" : "Papers"}</span>
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
