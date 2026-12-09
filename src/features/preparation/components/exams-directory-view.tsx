"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { ExamHub } from "@/features/preparation/types";

export function ExamsDirectoryView({
  initialHubs = [],
}: {
  initialHubs?: ExamHub[];
}) {
  const { locale, trackedExamIds, toggleTrackedExam } = useDashboard();

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "પરીક્ષા હબ" : "Examinations Directory"}
        description={
          locale === "gu"
            ? "દરેક પરીક્ષા માટે ભરતી, પાત્રતા, અભ્યાસક્રમ, પ્રશ્નપત્રો અને પરિણામોનું એકીકૃત કેન્દ્ર."
            : "Centralized exam hubs combining recruitment, eligibility, syllabus, previous papers, cut-offs, and official updates."
        }
        actions={
          <Link
            href="/exams/calendar"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-semibold text-foreground hover:bg-secondary"
          >
            <Calendar className="size-4" aria-hidden="true" />
            <span>Exam Calendar</span>
          </Link>
        }
      />

      {initialHubs.length === 0 ? (
        <EmptyState
          title="No examination hubs published yet"
          description="Synchronize official recruitment sources or check back once exam schedules are ingested."
        />
      ) : (
      <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
        {initialHubs.map((hub) => {
          const isTracked = trackedExamIds.includes(hub.recruitmentId);
          return (
            <article
              key={hub.id}
              className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">{hub.authorityShort}</Badge>
                  {hub.nextExamDateLabel ? (
                    <Badge variant="info">{hub.nextExamDateLabel}</Badge>
                  ) : (
                    <Badge variant="neutral">Exam date not announced</Badge>
                  )}
                </div>
                <Link
                  href={`/exams/${hub.slug}`}
                  className="text-base font-semibold text-foreground hover:text-primary hover:underline"
                >
                  {locale === "gu" ? hub.titleGu : hub.title}
                </Link>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {locale === "gu" ? hub.overviewGu : hub.overview}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant={isTracked ? "secondary" : "outline"}
                  size="sm"
                  aria-pressed={isTracked}
                  onClick={() => toggleTrackedExam(hub.recruitmentId)}
                >
                  <Bookmark
                    className={cn(
                      "size-4",
                      isTracked && "fill-primary text-primary"
                    )}
                    aria-hidden="true"
                  />
                  <span>{isTracked ? "Tracked" : "Track Exam"}</span>
                </Button>
                <Link
                  href={`/exams/${hub.slug}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  <span>Open Hub</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
      )}
    </PageContainer>
  );
}
