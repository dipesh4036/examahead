"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  Briefcase,
  CalendarDays,
  Clock,
  ExternalLink,
  Search,
  X,
} from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import type { ExamHub } from "@/features/preparation/types";

type ExamStatusTab = "all" | "upcoming" | "completed";
type BoardFilter = "all" | "GSSSB" | "GPSSB" | "GHC" | "GPRB" | "GPSC";

const STATUS_TABS: Array<{ id: ExamStatusTab; label: string }> = [
  { id: "all", label: "All Exams" },
  { id: "upcoming", label: "Upcoming" },
  { id: "completed", label: "Completed" },
];

const BOARD_FILTERS: Array<{ value: BoardFilter; label: string }> = [
  { value: "all", label: "All Boards" },
  { value: "GSSSB", label: "GSSSB" },
  { value: "GPSSB", label: "GPSSB" },
  { value: "GHC", label: "GHC" },
  { value: "GPRB", label: "GPRB" },
  { value: "GPSC", label: "GPSC" },
];

type ExamStatusKey = NonNullable<ExamHub["nextExamStatus"]>;

const STATUS_BADGE_MAP: Record<
  ExamStatusKey,
  { label: string; variant: "success-light" | "warning-light" | "outline" }
> = {
  confirmed: { label: "Confirmed", variant: "success-light" },
  tentative: { label: "Tentative", variant: "warning-light" },
  completed: { label: "Completed", variant: "outline" },
  unannounced: { label: "Unannounced", variant: "outline" },
};

function formatDaysRemaining(daysRemaining: number | null): string | null {
  if (daysRemaining === null || daysRemaining < 0) return null;
  if (daysRemaining === 0) return "Today";
  if (daysRemaining === 1) return "1 day left";
  return `${daysRemaining} days left`;
}

function isUpcomingExam(exam: ExamHub): boolean {
  return (
    exam.nextExamStatus === "confirmed" || exam.nextExamStatus === "tentative"
  );
}

interface ExamsDirectoryClientProps {
  items: ExamHub[];
  total?: number;
}

export function ExamsDirectoryClient({
  items,
  total,
}: ExamsDirectoryClientProps) {
  const [tab, setTab] = React.useState<ExamStatusTab>("all");
  const [board, setBoard] = React.useState<BoardFilter>("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const counts = React.useMemo(() => {
    let upcoming = 0;
    let completed = 0;
    for (const item of items) {
      if (isUpcomingExam(item)) upcoming += 1;
      else if (item.nextExamStatus === "completed") completed += 1;
    }
    return {
      all: items.length,
      upcoming,
      completed,
    };
  }, [items]);

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return items.filter((exam) => {
      if (tab === "upcoming" && !isUpcomingExam(exam)) return false;
      if (tab === "completed" && exam.nextExamStatus !== "completed") {
        return false;
      }

      if (board !== "all" && exam.authorityShort !== board) return false;

      if (q) {
        const haystack = [
          exam.title,
          exam.titleGu,
          exam.authorityShort,
          exam.authorityFull,
          exam.overview,
          exam.overviewGu,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [board, items, searchQuery, tab]);

  const hasActiveFilters =
    tab !== "all" || board !== "all" || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setTab("all");
    setBoard("all");
    setSearchQuery("");
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Page Header & Quick Actions */}
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="type-page-heading text-foreground">Exams Directory</h1>
          <p className="type-body text-muted-foreground">
            Gujarat government exam dates, selection stages, exam patterns, and
            official links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/exams/calendar"
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover"
          >
            <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Exam calendar</span>
          </Link>

          <Link
            href="/notifications"
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-3.5 type-meta font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <Bell className="size-4 shrink-0" aria-hidden="true" />
            <span>Enable exam reminder</span>
          </Link>
        </div>
      </header>

      {/* Search & Filters Frame */}
      <Frame spacing="default">
        <FramePanel className="flex min-w-0 flex-col gap-4">
          {/* Top Row: Search + Tabs */}
          <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Exam status filter"
              className="flex flex-wrap items-center gap-1.5"
            >
              {STATUS_TABS.map((t) => {
                const active = tab === t.id;
                const count = counts[t.id];
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-md px-3 type-body transition-colors",
                      active
                        ? "bg-selected font-semibold text-selected-foreground"
                        : "font-medium text-muted-foreground hover:bg-hover hover:text-foreground"
                    )}
                  >
                    <span>{t.label}</span>
                    <Badge variant="outline" className="tabular-nums">
                      {count}
                    </Badge>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full min-w-0 lg:max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search by exam or board"
                placeholder="Search by exam or board..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-h-11 w-full rounded-md border border-input bg-background pr-11 pl-9 type-body text-foreground placeholder:text-muted-foreground"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-0 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Board Filter Pills */}
          <div
            role="group"
            aria-label="Filter by board"
            className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3"
          >
            {BOARD_FILTERS.map((b) => {
              const active = board === b.value;
              return (
                <button
                  key={b.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBoard(b.value)}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-md border px-3 type-meta transition-colors",
                    active
                      ? "border-primary bg-selected font-semibold text-selected-foreground"
                      : "border-border bg-background font-medium text-muted-foreground hover:bg-hover hover:text-foreground"
                  )}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
        </FramePanel>
      </Frame>

      {/* Results Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-meta text-muted-foreground tabular-nums" role="status">
          Showing {filteredItems.length} of {total ?? items.length} exams
        </p>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-h-11 items-center rounded-md px-2.5 type-meta font-medium text-primary transition-colors hover:bg-hover"
          >
            Reset filters
          </button>
        ) : null}
      </div>

      {/* Exam List or Empty State */}
      {filteredItems.length === 0 ? (
        <Frame spacing="default">
          <FramePanel className="flex flex-col items-start gap-3">
            <div className="flex flex-col gap-1">
              <p className="type-job-title text-foreground">
                No exams match your filters
              </p>
              <p className="type-body text-muted-foreground">
                Try clearing your search or switching to All Boards and All
                Exams.
              </p>
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 type-meta font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                Show all exams
              </button>
            ) : null}
          </FramePanel>
        </Frame>
      ) : (
        <div className="flex min-w-0 flex-col gap-4">
          {filteredItems.map((exam) => {
            const statusKey: ExamStatusKey =
              exam.nextExamStatus ?? "unannounced";
            const statusBadge = STATUS_BADGE_MAP[statusKey];
            const countdownLabel = formatDaysRemaining(exam.daysRemaining);
            const hasStages = Boolean(exam.stages && exam.stages.length > 0);

            return (
              <Frame key={exam.id} spacing="default">
                <FrameHeader className="gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary-light">
                        {exam.authorityShort}
                      </Badge>
                      <Badge variant={statusBadge.variant}>
                        {statusBadge.label}
                      </Badge>
                      {countdownLabel ? (
                        <Badge variant="outline" className="tabular-nums">
                          {countdownLabel}
                        </Badge>
                      ) : null}
                    </div>

                    {exam.nextExamDateLabel ? (
                      <span className="inline-flex items-center gap-1.5 type-meta font-medium text-foreground tabular-nums">
                        <CalendarDays
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span>{exam.nextExamDateLabel}</span>
                      </span>
                    ) : null}
                  </div>

                  <div className="flex min-w-0 flex-col gap-0.5">
                    <FrameTitle className="type-job-title break-words text-foreground">
                      {exam.title}
                    </FrameTitle>
                    {exam.titleGu && exam.titleGu !== exam.title ? (
                      <p
                        lang="gu"
                        className="font-gujarati type-meta break-words text-muted-foreground"
                      >
                        {exam.titleGu}
                      </p>
                    ) : null}
                    <FrameDescription className="type-caption break-words">
                      {exam.authorityFull}
                    </FrameDescription>
                  </div>
                </FrameHeader>

                <FramePanel className="flex min-w-0 flex-col gap-4">
                  {/* Overview */}
                  <p className="type-body break-words text-foreground">
                    {exam.overview}
                  </p>

                  {/* Selection Stages & Exam Pattern */}
                  <div className="flex min-w-0 flex-col gap-2 border-t border-border pt-3">
                    <h2 className="type-meta font-semibold text-foreground">
                      Selection stages &amp; exam pattern
                    </h2>

                    {hasStages ? (
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {exam.stages!.map((stage, index) => {
                          const hasMarks =
                            stage.totalMarks !== null &&
                            stage.totalMarks !== undefined;
                          const hasDuration = Boolean(stage.duration?.trim());
                          const hasNegative = Boolean(
                            stage.negativeMarking?.trim()
                          );

                          return (
                            <li
                              key={`${exam.id}-stage-${index}-${stage.name}`}
                              className="flex min-w-0 flex-col gap-1.5 rounded-md border border-border bg-background p-3"
                            >
                              <span className="type-meta font-semibold break-words text-foreground">
                                {index + 1}. {stage.name}
                              </span>

                              {hasMarks || hasDuration || hasNegative ? (
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 type-caption text-muted-foreground">
                                  {hasMarks ? (
                                    <span className="tabular-nums">
                                      Total marks: {stage.totalMarks}
                                    </span>
                                  ) : null}
                                  {hasDuration ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Clock
                                        className="size-3.5 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>{stage.duration}</span>
                                    </span>
                                  ) : null}
                                  {hasNegative ? (
                                    <span>
                                      Negative marking: {stage.negativeMarking}
                                    </span>
                                  ) : null}
                                </div>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="type-meta text-muted-foreground">
                        Selection stages and exam pattern details are not yet
                        published.
                      </p>
                    )}
                  </div>

                  {/* Links & Actions */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    {exam.officialUrl ? (
                      <a
                        href={exam.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover hover:text-primary"
                      >
                        <span>Official notification / Call letter</span>
                        <ExternalLink
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    ) : null}

                    {exam.recruitmentSlug ? (
                      <Link
                        href={`/jobs/${exam.recruitmentSlug}`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover hover:text-primary"
                      >
                        <Briefcase
                          className="size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span>Related recruitment</span>
                      </Link>
                    ) : null}

                    {exam.syllabusSlug ? (
                      <Link
                        href={`/preparation/syllabus/${exam.syllabusSlug}`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover hover:text-primary"
                      >
                        <BookOpen
                          className="size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span>Syllabus</span>
                      </Link>
                    ) : null}

                    <Link
                      href="/exams/calendar"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover hover:text-primary"
                    >
                      <CalendarDays
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span>Calendar</span>
                    </Link>

                    <Link
                      href="/notifications"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 type-meta font-medium text-primary transition-colors hover:bg-hover"
                    >
                      <Bell className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>Enable exam reminder</span>
                    </Link>
                  </div>
                </FramePanel>
              </Frame>
            );
          })}
        </div>
      )}
    </div>
  );
}
