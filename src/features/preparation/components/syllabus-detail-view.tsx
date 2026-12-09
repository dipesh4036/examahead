"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer } from "@/components/layout/primitives";
import { DataTrustBadge } from "@/components/shared/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { ExamSyllabus } from "@/features/preparation/types";

export function SyllabusDetailView({ syllabus }: { syllabus: ExamSyllabus }) {
  const {
    locale,
    savedResourceIds,
    toggleSavedResource,
    completedTopicIds,
    toggleCompletedTopic,
    recordRecentResource,
  } = useDashboard();

  React.useEffect(() => {
    recordRecentResource(syllabus.id);
  }, [recordRecentResource, syllabus.id]);

  const isSaved = savedResourceIds.includes(syllabus.id);

  const allTopicIds = React.useMemo(
    () =>
      syllabus.stages.flatMap((st) =>
        st.subjects.flatMap((sub) => sub.topics.map((t) => t.id))
      ),
    [syllabus]
  );

  const completedCount = allTopicIds.filter((id) =>
    completedTopicIds.includes(id)
  ).length;
  const remainingCount = allTopicIds.length - completedCount;

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/preparation/syllabus"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to syllabus library</span>
          </Link>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            Updated {syllabus.lastUpdatedLabel}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{syllabus.authorityShort}</Badge>
              <DataTrustBadge
                state={
                  syllabus.verificationStatus === "verified" ? "verified" : "extracted"
                }
              />
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                Advt. {syllabus.adNumber}
              </span>
            </div>
            <h1 className="font-serif text-2xl leading-tight font-normal tracking-[-0.02em] text-foreground md:text-[34px]">
              {locale === "gu" ? syllabus.examTitleGu : syllabus.examTitle}
            </h1>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={isSaved}
              onClick={() => toggleSavedResource(syllabus.id)}
            >
              <Bookmark
                className={cn("size-4", isSaved && "fill-primary text-primary")}
                aria-hidden="true"
              />
              <span>{isSaved ? "Saved" : "Save"}</span>
            </Button>
            <a
              href={syllabus.officialPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <span>Official Syllabus PDF</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* Isolated P1 Preview: Topic Completion Tracker */}
      <section
        aria-labelledby="p1-tracker"
        className="flex flex-col justify-between gap-3 rounded-lg border border-dashed border-border bg-card px-5 py-4 sm:flex-row sm:items-center"
      >
        <div>
          <div className="flex items-center gap-2">
            <h2 id="p1-tracker" className="text-sm font-semibold text-foreground">
              Topic Completion Tracker
            </h2>
            <Badge variant="brass">P1 Preview · Local</Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Check off topics below to track your personal study coverage locally.
          </p>
        </div>
        <div className="flex items-center gap-5 font-mono text-xs tabular-nums">
          <div>
            <span className="block text-muted-foreground">Completed</span>
            <span className="text-base font-semibold text-foreground">
              {completedCount}
            </span>
          </div>
          <div>
            <span className="block text-muted-foreground">Remaining</span>
            <span className="text-base font-semibold text-foreground">
              {remainingCount}
            </span>
          </div>
        </div>
      </section>

      {/* Stage Tabs */}
      <Tabs defaultValue={syllabus.stages[0]?.id}>
        <TabsList aria-label="Exam stages">
          {syllabus.stages.map((st) => (
            <TabsTrigger key={st.id} value={st.id}>
              {locale === "gu" ? st.stageNameGu : st.stageName}
            </TabsTrigger>
          ))}
        </TabsList>

        {syllabus.stages.map((st) => (
          <TabsContent key={st.id} value={st.id} className="flex flex-col gap-5 pt-2">
            <dl className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-muted-foreground">Total Marks</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                  {st.totalMarks ?? "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Duration</dt>
                <dd className="mt-0.5 font-mono text-sm font-medium text-foreground tabular-nums">
                  {st.duration ?? "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Negative Marking</dt>
                <dd className="mt-0.5 text-sm font-medium text-foreground">
                  {st.negativeMarking ?? "None"}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-4">
              {st.subjects.map((sub) => {
                const subDone = sub.topics.filter((t) =>
                  completedTopicIds.includes(t.id)
                ).length;
                return (
                  <div
                    key={sub.id}
                    className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
                      <h3 className="text-base font-semibold text-foreground">
                        {locale === "gu" ? sub.nameGu : sub.name}
                      </h3>
                      <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                        {sub.marksWeight !== null ? (
                          <Badge variant="neutral">{sub.marksWeight} marks</Badge>
                        ) : null}
                        <span>
                          {subDone}/{sub.topics.length} topics
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      {sub.topics.map((topic) => (
                        <Checkbox
                          key={topic.id}
                          label={locale === "gu" ? topic.titleGu : topic.title}
                          checked={completedTopicIds.includes(topic.id)}
                          onCheckedChange={() => toggleCompletedTopic(topic.id)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </PageContainer>
  );
}
