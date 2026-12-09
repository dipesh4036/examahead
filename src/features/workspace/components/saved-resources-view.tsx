"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, Search } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { Recruitment } from "@/features/jobs/types";
import type {
  ExamHub,
  ExamSyllabus,
  QuestionPaper,
} from "@/features/preparation/types";
import type { RecruitmentUpdate } from "@/features/updates/types";

export function SavedResourcesView({
  jobs = [],
  examHubs = [],
  updates = [],
  syllabi = [],
  papers = [],
}: {
  jobs?: Recruitment[];
  examHubs?: ExamHub[];
  updates?: RecruitmentUpdate[];
  syllabi?: ExamSyllabus[];
  papers?: QuestionPaper[];
}) {
  const {
    locale,
    bookmarkedIds,
    toggleBookmark,
    trackedExamIds,
    toggleTrackedExam,
    bookmarkedUpdateIds,
    toggleUpdateBookmark,
    savedResourceIds,
    toggleSavedResource,
  } = useDashboard();

  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();

  const savedJobs = jobs.filter(
    (j) =>
      bookmarkedIds.includes(j.id) &&
      (!q || j.title.toLowerCase().includes(q) || j.authorityShort.toLowerCase().includes(q))
  );

  const trackedExams = examHubs.filter(
    (h) =>
      trackedExamIds.includes(h.recruitmentId) &&
      (!q || h.title.toLowerCase().includes(q) || h.authorityShort.toLowerCase().includes(q))
  );

  const savedUpdates = updates.filter(
    (u) =>
      bookmarkedUpdateIds.includes(u.id) &&
      (!q || u.title.toLowerCase().includes(q) || u.authorityShort.toLowerCase().includes(q))
  );

  const savedSyllabi = syllabi.filter(
    (s) =>
      savedResourceIds.includes(s.id) &&
      (!q || s.examTitle.toLowerCase().includes(q))
  );

  const savedPapers = papers.filter(
    (p) =>
      savedResourceIds.includes(p.id) &&
      (!q || p.examName.toLowerCase().includes(q))
  );

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "સાચવેલા સંસાધનો" : "Saved Resources"}
        description="Centralized bookmarks synchronized across Jobs, Exam Hubs, Updates, Syllabi, and Previous Papers."
      />

      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search saved items..."
          aria-label="Search saved resources"
          className="pl-10"
        />
      </div>

      <Tabs defaultValue="jobs">
        <TabsList aria-label="Saved resource categories">
          <TabsTrigger value="jobs">Jobs ({savedJobs.length})</TabsTrigger>
          <TabsTrigger value="exams">Exams ({trackedExams.length})</TabsTrigger>
          <TabsTrigger value="updates">Updates ({savedUpdates.length})</TabsTrigger>
          <TabsTrigger value="syllabus">Syllabus ({savedSyllabi.length})</TabsTrigger>
          <TabsTrigger value="papers">Papers ({savedPapers.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="pt-2">
          {savedJobs.length === 0 ? (
            <EmptyState
              title="No saved jobs"
              description="Bookmark recruitments from Discover Jobs to keep them here."
            />
          ) : (
            <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
              {savedJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <Badge variant="neutral">{job.authorityShort}</Badge>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {job.adNumber}
                      </span>
                    </div>
                    <Link
                      href={`/jobs/${job.slug}`}
                      className="text-sm font-semibold text-foreground hover:underline"
                    >
                      {locale === "gu" ? job.titleGu : job.title}
                    </Link>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toggleBookmark(job.id)}
                  >
                    <Bookmark className="size-3.5 fill-primary text-primary" aria-hidden="true" />
                    <span>Remove</span>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="exams" className="pt-2">
          {trackedExams.length === 0 ? (
            <EmptyState
              title="No tracked exams"
              description="Track examinations from Exam Hubs or Exam Calendar."
            />
          ) : (
            <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
              {trackedExams.map((hub) => (
                <div
                  key={hub.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <Link
                    href={`/exams/${hub.slug}`}
                    className="text-sm font-semibold text-foreground hover:underline"
                  >
                    {locale === "gu" ? hub.titleGu : hub.title}
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toggleTrackedExam(hub.recruitmentId)}
                  >
                    Untrack
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="updates" className="pt-2">
          {savedUpdates.length === 0 ? (
            <EmptyState
              title="No saved updates"
              description="Bookmark notices from Latest Updates."
            />
          ) : (
            <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
              {savedUpdates.map((upd) => (
                <div
                  key={upd.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <Link
                    href={`/updates/${upd.slug}`}
                    className="text-sm font-semibold text-foreground hover:underline"
                  >
                    {locale === "gu" ? upd.titleGu : upd.title}
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toggleUpdateBookmark(upd.id)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="syllabus" className="pt-2">
          {savedSyllabi.length === 0 ? (
            <EmptyState
              title="No saved syllabi"
              description="Save exam syllabi from Preparation."
            />
          ) : (
            <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
              {savedSyllabi.map((syl) => (
                <div
                  key={syl.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <Link
                    href={`/preparation/syllabus/${syl.slug}`}
                    className="text-sm font-semibold text-foreground hover:underline"
                  >
                    {locale === "gu" ? syl.examTitleGu : syl.examTitle}
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toggleSavedResource(syl.id)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="papers" className="pt-2">
          {savedPapers.length === 0 ? (
            <EmptyState
              title="No saved question papers"
              description="Bookmark official paper entries from Previous Papers."
            />
          ) : (
            <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
              {savedPapers.map((pap) => (
                <div
                  key={pap.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <a
                    href={pap.officialPaperUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground hover:underline"
                  >
                    <span>
                      {pap.examName} ({pap.year})
                    </span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toggleSavedResource(pap.id)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
