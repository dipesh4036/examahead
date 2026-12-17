"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer } from "@/components/layout/primitives";
import { DataTrustBadge } from "@/components/shared/status-badges";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { ExamSyllabus } from "@/features/preparation/types";

export function SyllabusDetailView({
  syllabus,
  isAuthenticated = false,
}: {
  syllabus: ExamSyllabus;
  isAuthenticated?: boolean;
}) {
  const {
    locale,
    savedResourceIds,
    toggleSavedResource,
    completedTopicIds,
    toggleCompletedTopic,
    recordRecentResource,
  } = useDashboard();

  React.useEffect(() => {
    if (isAuthenticated) {
      recordRecentResource(syllabus.id);
    }
  }, [isAuthenticated, recordRecentResource, syllabus.id]);

  const isSaved = isAuthenticated && savedResourceIds.includes(syllabus.id);

  const allTopicIds = React.useMemo(
    () =>
      syllabus.stages.flatMap((st) =>
        st.subjects.flatMap((sub) => sub.topics.map((t) => t.id)),
      ),
    [syllabus],
  );

  const completedCount = isAuthenticated
    ? allTopicIds.filter((id) => completedTopicIds.includes(id)).length
    : 0;
  const remainingCount = allTopicIds.length - completedCount;

  return (
    <PageContainer lang={locale} className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 border-b border-border pb-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/preparation/syllabus"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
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
                  syllabus.verificationStatus === "verified"
                    ? "verified"
                    : "extracted"
                }
              />
              {syllabus.adNumber !== "N/A" ? (
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  Advt. {syllabus.adNumber}
                </span>
              ) : null}
            </div>
            <h1
              className={cn(
                "text-2xl font-semibold tracking-[-0.02em] text-foreground md:text-[28px]",
                locale === "gu" ? "leading-[1.65]" : "leading-[1.25]",
              )}
            >
              {locale === "gu" ? syllabus.examTitleGu : syllabus.examTitle}
            </h1>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {isAuthenticated ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={isSaved}
                onClick={() => toggleSavedResource(syllabus.id)}
              >
                <Bookmark
                  className={cn(
                    "size-4",
                    isSaved && "fill-primary text-primary",
                  )}
                  aria-hidden="true"
                />
                <span>{isSaved ? "Saved" : "Save"}</span>
              </Button>
            ) : null}
            <a
              href={syllabus.officialPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              <span>Official Syllabus PDF</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* Topic Completion Tracker */}
      <section
        aria-labelledby="p1-tracker"
        className="flex flex-col justify-between gap-3 rounded-lg border border-dashed border-border bg-card px-5 py-4 sm:flex-row sm:items-center"
      >
        <div>
          <h2 id="p1-tracker" className="text-sm font-semibold text-foreground">
            Topic Completion Tracker
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isAuthenticated
              ? "Check off topics below to save your study progress to your account."
              : "Sign in to track completed topics across your devices."}
          </p>
        </div>
        {isAuthenticated ? (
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
        ) : (
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(`/preparation/syllabus/${syllabus.slug}`)}`}
            className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-md border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Sign in to track
          </Link>
        )}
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
          <TabsContent
            key={st.id}
            value={st.id}
            className="flex flex-col gap-5 pt-2"
          >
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
                const subDone = isAuthenticated
                  ? sub.topics.filter((t) => completedTopicIds.includes(t.id))
                      .length
                  : 0;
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
                          {isAuthenticated
                            ? `${subDone}/${sub.topics.length} topics`
                            : `${sub.topics.length} topics`}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      {sub.topics.map((topic) => (
                        <Checkbox
                          key={topic.id}
                          label={locale === "gu" ? topic.titleGu : topic.title}
                          disabled={!isAuthenticated}
                          checked={
                            isAuthenticated && completedTopicIds.includes(topic.id)
                          }
                          onCheckedChange={() => {
                            if (isAuthenticated) {
                              toggleCompletedTopic(topic.id);
                            }
                          }}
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
