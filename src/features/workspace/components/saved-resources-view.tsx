"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Search,
} from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { Recruitment } from "@/features/jobs/types";
import type {
  ExamHub,
  ExamSyllabus,
  QuestionPaper,
} from "@/features/preparation/types";
import type { RecruitmentUpdate } from "@/features/updates/types";

type SavedTab = "jobs" | "exams" | "updates" | "syllabus" | "papers";
const VALID_TABS: SavedTab[] = ["jobs", "exams", "updates", "syllabus", "papers"];
const PAGE_SIZE = 10;

function PaginationFooter({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
      <span>
        Page <span className="font-mono tabular-nums">{page}</span> of{" "}
        <span className="font-mono tabular-nums">{totalPages}</span> (
        <span className="font-mono tabular-nums">{totalItems}</span> saved)
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-10 sm:min-h-8"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span>Previous</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-10 sm:min-h-8"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <span>Next</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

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

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawTab = searchParams.get("tab") ?? "jobs";
  const activeTab: SavedTab = VALID_TABS.includes(rawTab as SavedTab)
    ? (rawTab as SavedTab)
    : "jobs";
  const query = searchParams.get("q") ?? "";
  const sort = searchParams.get("sort") === "title" ? "title" : "default";
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

  const updateParams = (updatesMap: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updatesMap)) {
      if (
        !value ||
        (key === "tab" && value === "jobs") ||
        (key === "sort" && value === "default") ||
        (key === "page" && value === "1")
      ) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const q = query.trim().toLowerCase();

  const savedJobs = React.useMemo(() => {
    const list = jobs.filter(
      (j) =>
        bookmarkedIds.includes(j.id) &&
        (!q ||
          j.title.toLowerCase().includes(q) ||
          j.titleGu.toLowerCase().includes(q) ||
          j.authorityShort.toLowerCase().includes(q) ||
          j.adNumber.toLowerCase().includes(q))
    );
    return sort === "title"
      ? [...list].sort((a, b) => a.title.localeCompare(b.title))
      : list;
  }, [bookmarkedIds, jobs, q, sort]);

  const missingJobIds = React.useMemo(
    () =>
      q
        ? []
        : bookmarkedIds.filter((id) => !jobs.some((j) => j.id === id)),
    [bookmarkedIds, jobs, q]
  );

  const trackedExams = React.useMemo(() => {
    const list = examHubs.filter(
      (h) =>
        trackedExamIds.includes(h.recruitmentId) &&
        (!q ||
          h.title.toLowerCase().includes(q) ||
          h.titleGu.toLowerCase().includes(q) ||
          h.authorityShort.toLowerCase().includes(q))
    );
    return sort === "title"
      ? [...list].sort((a, b) => a.title.localeCompare(b.title))
      : list;
  }, [examHubs, q, sort, trackedExamIds]);

  const missingTrackedExamIds = React.useMemo(
    () =>
      q
        ? []
        : trackedExamIds.filter(
            (id) => !examHubs.some((h) => h.recruitmentId === id)
          ),
    [examHubs, q, trackedExamIds]
  );

  const savedUpdates = React.useMemo(() => {
    const list = updates.filter(
      (u) =>
        bookmarkedUpdateIds.includes(u.id) &&
        (!q ||
          u.title.toLowerCase().includes(q) ||
          u.titleGu.toLowerCase().includes(q) ||
          u.authorityShort.toLowerCase().includes(q))
    );
    return sort === "title"
      ? [...list].sort((a, b) => a.title.localeCompare(b.title))
      : list;
  }, [bookmarkedUpdateIds, q, sort, updates]);

  const missingUpdateIds = React.useMemo(
    () =>
      q
        ? []
        : bookmarkedUpdateIds.filter((id) => !updates.some((u) => u.id === id)),
    [bookmarkedUpdateIds, q, updates]
  );

  const savedSyllabi = React.useMemo(() => {
    const list = syllabi.filter(
      (s) =>
        savedResourceIds.includes(s.id) &&
        (!q ||
          s.examTitle.toLowerCase().includes(q) ||
          s.examTitleGu.toLowerCase().includes(q) ||
          s.authorityShort.toLowerCase().includes(q))
    );
    return sort === "title"
      ? [...list].sort((a, b) => a.examTitle.localeCompare(b.examTitle))
      : list;
  }, [q, savedResourceIds, sort, syllabi]);

  const savedPapers = React.useMemo(() => {
    const list = papers.filter(
      (p) =>
        savedResourceIds.includes(p.id) &&
        (!q ||
          p.examName.toLowerCase().includes(q) ||
          p.examNameGu.toLowerCase().includes(q) ||
          p.subject.toLowerCase().includes(q))
    );
    return sort === "title"
      ? [...list].sort((a, b) => a.examName.localeCompare(b.examName))
      : list;
  }, [papers, q, savedResourceIds, sort]);

  const paginate = <T,>(items: T[]) => {
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const page = Math.min(currentPage, totalPages);
    const slice = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return { slice, page, totalPages };
  };

  const jobsPage = paginate(savedJobs);
  const examsPage = paginate(trackedExams);
  const updatesPage = paginate(savedUpdates);
  const syllabiPage = paginate(savedSyllabi);
  const papersPage = paginate(savedPapers);

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "સાચવેલા સંસાધનો" : "Saved Resources"}
        description="Centralized bookmarks synchronized across Jobs, Exam Hubs, Updates, Syllabi, and Previous Papers."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => updateParams({ q: e.target.value, page: "1" })}
            placeholder="Search saved items..."
            aria-label="Search saved resources"
            className="min-h-11 pl-10 text-base sm:min-h-10 sm:text-sm"
          />
        </div>

        <div className="w-full sm:w-44">
          <Select
            value={sort}
            onValueChange={(val) =>
              updateParams({ sort: val ?? "default", page: "1" })
            }
          >
            <SelectTrigger aria-label="Sort saved resources" className="min-h-11 sm:min-h-10">
              <SelectValue>
                {sort === "title" ? "Title (A–Z)" : "Recently saved"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Recently saved</SelectItem>
              <SelectItem value="title">Title (A–Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(val) =>
          updateParams({ tab: val as SavedTab, page: "1" })
        }
      >
        <TabsList aria-label="Saved resource categories">
          <TabsTrigger value="jobs">
            Jobs (<span className="font-mono tabular-nums">{savedJobs.length + missingJobIds.length}</span>)
          </TabsTrigger>
          <TabsTrigger value="exams">
            Exams (<span className="font-mono tabular-nums">{trackedExams.length + missingTrackedExamIds.length}</span>)
          </TabsTrigger>
          <TabsTrigger value="updates">
            Updates (<span className="font-mono tabular-nums">{savedUpdates.length + missingUpdateIds.length}</span>)
          </TabsTrigger>
          <TabsTrigger value="syllabus">
            Syllabus (<span className="font-mono tabular-nums">{savedSyllabi.length}</span>)
          </TabsTrigger>
          <TabsTrigger value="papers">
            Papers (<span className="font-mono tabular-nums">{savedPapers.length}</span>)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="flex flex-col gap-4 pt-2">
          {savedJobs.length === 0 && missingJobIds.length === 0 ? (
            <EmptyState
              title={q ? "No saved jobs match your search" : "No saved jobs"}
              description={
                q
                  ? "Clear the search filter to see all saved recruitments."
                  : "Bookmark recruitments from Discover Jobs to keep them here."
              }
              actionLabel={q ? "Clear search" : "Discover Jobs"}
              onAction={
                q
                  ? () => updateParams({ q: null, page: "1" })
                  : () => router.push("/jobs")
              }
            />
          ) : (
            <>
              <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
                {jobsPage.slice.map((job) => (
                  <div
                    key={job.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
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
                        className="text-sm font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {locale === "gu" ? job.titleGu : job.title}
                      </Link>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 self-start sm:min-h-8 sm:self-auto"
                      onClick={() => toggleBookmark(job.id)}
                    >
                      <Bookmark className="size-3.5 fill-primary text-primary" aria-hidden="true" />
                      <span>Remove</span>
                    </Button>
                  </div>
                ))}
                {missingJobIds.map((id) => (
                  <div
                    key={id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium text-muted-foreground">
                        Unavailable or archived recruitment
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ID: <span className="font-mono">{id}</span>
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 self-start sm:min-h-8 sm:self-auto"
                      onClick={() => toggleBookmark(id)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
              <PaginationFooter
                page={jobsPage.page}
                totalPages={jobsPage.totalPages}
                totalItems={savedJobs.length}
                onPageChange={(p) => updateParams({ page: String(p) })}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="exams" className="flex flex-col gap-4 pt-2">
          {trackedExams.length === 0 && missingTrackedExamIds.length === 0 ? (
            <EmptyState
              title={q ? "No tracked exams match your search" : "No tracked exams"}
              description="Track examinations from Exam Hubs or Exam Calendar."
              actionLabel={q ? "Clear search" : "Browse Exams"}
              onAction={
                q
                  ? () => updateParams({ q: null, page: "1" })
                  : () => router.push("/exams")
              }
            />
          ) : (
            <>
              <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
                {examsPage.slice.map((hub) => (
                  <div
                    key={hub.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Badge variant="neutral" className="w-fit">
                        {hub.authorityShort}
                      </Badge>
                      <Link
                        href={`/exams/${hub.slug}`}
                        className="text-sm font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {locale === "gu" ? hub.titleGu : hub.title}
                      </Link>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 self-start sm:min-h-8 sm:self-auto"
                      onClick={() => toggleTrackedExam(hub.recruitmentId)}
                    >
                      Untrack
                    </Button>
                  </div>
                ))}
                {missingTrackedExamIds.map((id) => (
                  <div
                    key={id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <span className="text-sm text-muted-foreground">
                      Unavailable exam hub (<span className="font-mono text-xs">{id}</span>)
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 self-start sm:min-h-8 sm:self-auto"
                      onClick={() => toggleTrackedExam(id)}
                    >
                      Untrack
                    </Button>
                  </div>
                ))}
              </div>
              <PaginationFooter
                page={examsPage.page}
                totalPages={examsPage.totalPages}
                totalItems={trackedExams.length}
                onPageChange={(p) => updateParams({ page: String(p) })}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="updates" className="flex flex-col gap-4 pt-2">
          {savedUpdates.length === 0 && missingUpdateIds.length === 0 ? (
            <EmptyState
              title={q ? "No saved updates match your search" : "No saved updates"}
              description="Bookmark notices from Latest Updates."
              actionLabel={q ? "Clear search" : "Latest Updates"}
              onAction={
                q
                  ? () => updateParams({ q: null, page: "1" })
                  : () => router.push("/updates")
              }
            />
          ) : (
            <>
              <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
                {updatesPage.slice.map((upd) => (
                  <div
                    key={upd.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Badge variant="neutral" className="w-fit">
                        {upd.authorityShort}
                      </Badge>
                      <Link
                        href={`/updates/${upd.slug}`}
                        className="text-sm font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {locale === "gu" ? upd.titleGu : upd.title}
                      </Link>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 self-start sm:min-h-8 sm:self-auto"
                      onClick={() => toggleUpdateBookmark(upd.id)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                {missingUpdateIds.map((id) => (
                  <div
                    key={id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <span className="text-sm text-muted-foreground">
                      Unavailable update (<span className="font-mono text-xs">{id}</span>)
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 self-start sm:min-h-8 sm:self-auto"
                      onClick={() => toggleUpdateBookmark(id)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
              <PaginationFooter
                page={updatesPage.page}
                totalPages={updatesPage.totalPages}
                totalItems={savedUpdates.length}
                onPageChange={(p) => updateParams({ page: String(p) })}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="syllabus" className="flex flex-col gap-4 pt-2">
          {savedSyllabi.length === 0 ? (
            <EmptyState
              title={q ? "No saved syllabi match your search" : "No saved syllabi"}
              description="Save exam syllabi from Preparation."
              actionLabel={q ? "Clear search" : "Browse Syllabus"}
              onAction={
                q
                  ? () => updateParams({ q: null, page: "1" })
                  : () => router.push("/preparation/syllabus")
              }
            />
          ) : (
            <>
              <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
                {syllabiPage.slice.map((syl) => (
                  <div
                    key={syl.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <Link
                      href={`/preparation/syllabus/${syl.slug}`}
                      className="text-sm font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {locale === "gu" ? syl.examTitleGu : syl.examTitle}
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 self-start sm:min-h-8 sm:self-auto"
                      onClick={() => toggleSavedResource(syl.id)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
              <PaginationFooter
                page={syllabiPage.page}
                totalPages={syllabiPage.totalPages}
                totalItems={savedSyllabi.length}
                onPageChange={(p) => updateParams({ page: String(p) })}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="papers" className="flex flex-col gap-4 pt-2">
          {savedPapers.length === 0 ? (
            <EmptyState
              title={
                q ? "No saved question papers match your search" : "No saved question papers"
              }
              description="Bookmark official paper entries from Previous Papers."
              actionLabel={q ? "Clear search" : "Previous Papers"}
              onAction={
                q
                  ? () => updateParams({ q: null, page: "1" })
                  : () => router.push("/preparation/papers")
              }
            />
          ) : (
            <>
              <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
                {papersPage.slice.map((pap) => (
                  <div
                    key={pap.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <a
                      href={pap.officialPaperUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>
                        {pap.examName} (<span className="font-mono tabular-nums">{pap.year}</span>)
                      </span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 self-start sm:min-h-8 sm:self-auto"
                      onClick={() => toggleSavedResource(pap.id)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
              <PaginationFooter
                page={papersPage.page}
                totalPages={papersPage.totalPages}
                totalItems={savedPapers.length}
                onPageChange={(p) => updateParams({ page: String(p) })}
              />
            </>
          )}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
