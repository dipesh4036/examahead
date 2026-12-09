"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, ExternalLink, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { ExamSyllabus } from "@/features/preparation/types";

export function SyllabusLibraryView({
  initialSyllabi = [],
}: {
  initialSyllabi?: ExamSyllabus[];
}) {
  const { locale, savedResourceIds, toggleSavedResource, recordRecentResource } =
    useDashboard();
  const [query, setQuery] = React.useState("");
  const [authority, setAuthority] = React.useState("all");
  const [sort, setSort] = React.useState<"latest" | "title">("latest");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialSyllabi.filter((s) => {
      if (authority !== "all" && s.authorityShort !== authority) return false;
      if (q) {
        const hay = [
          s.examTitle,
          s.examTitleGu,
          s.authorityShort,
          s.adNumber,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) =>
      sort === "title"
        ? a.examTitle.localeCompare(b.examTitle)
        : b.lastUpdatedLabel.localeCompare(a.lastUpdatedLabel)
    );
  }, [initialSyllabi, authority, query, sort]);

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "અભ્યાસક્રમ પુસ્તકાલય" : "Syllabus Library"}
        description={
          locale === "gu"
            ? "પરીક્ષા મુજબ વિષયવાર ગુણભાર, સમયગાળો, નેગેટિવ માર્કિંગ અને સત્તાવાર PDF લિંક્સ."
            : "Stage-wise exam patterns, subject weightage, duration, negative marking, and official syllabus references."
        }
      />

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search syllabus by exam or board..."
            aria-label="Search syllabus"
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <Select
              value={authority}
              onValueChange={(val) => setAuthority(val ?? "all")}
            >
              <SelectTrigger aria-label="Filter by authority">
                <SelectValue>
                  {authority === "all" ? "All authorities" : authority}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All authorities</SelectItem>
                <SelectItem value="GPSC">GPSC</SelectItem>
                <SelectItem value="GSSSB">GSSSB</SelectItem>
                <SelectItem value="GPSSB">GPSSB</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-36">
            <Select
              value={sort}
              onValueChange={(val) => setSort((val ?? "latest") as "latest" | "title")}
            >
              <SelectTrigger aria-label="Sort syllabi">
                <SelectValue>
                  {sort === "latest" ? "Recently updated" : "Exam title"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="latest">Recently updated</SelectItem>
                <SelectItem value="title">Exam title</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching syllabus found"
          description="Clear search or authority filter to view available syllabi."
          actionLabel="Reset filters"
          onAction={() => {
            setQuery("");
            setAuthority("all");
          }}
        />
      ) : (
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {filtered.map((syl) => {
            const isSaved = savedResourceIds.includes(syl.id);
            const firstStage = syl.stages[0];
            return (
              <article
                key={syl.id}
                className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
              >
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{syl.authorityShort}</Badge>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      Advt. {syl.adNumber}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      Updated {syl.lastUpdatedLabel}
                    </span>
                  </div>

                  <Link
                    href={`/preparation/syllabus/${syl.slug}`}
                    onClick={() => recordRecentResource(syl.id)}
                    className="text-base font-semibold text-foreground hover:text-primary hover:underline"
                  >
                    {locale === "gu" ? syl.examTitleGu : syl.examTitle}
                  </Link>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                    <span>Stages: {syl.stages.length}</span>
                    {firstStage?.totalMarks ? (
                      <span className="font-mono tabular-nums">
                        {firstStage.stageName}: {firstStage.totalMarks} marks
                      </span>
                    ) : null}
                    {firstStage?.duration ? (
                      <span className="font-mono tabular-nums">
                        Duration: {firstStage.duration}
                      </span>
                    ) : null}
                    <span>
                      Negative: {firstStage?.negativeMarking ?? "None"}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={syl.officialPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1 rounded-md border border-border px-3 text-xs font-medium text-brass-text hover:bg-secondary"
                  >
                    <span>Official PDF</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-pressed={isSaved}
                    aria-label={isSaved ? "Remove saved syllabus" : "Bookmark syllabus"}
                    onClick={() => toggleSavedResource(syl.id)}
                  >
                    <Bookmark
                      className={cn(
                        "size-4",
                        isSaved && "fill-primary text-primary"
                      )}
                      aria-hidden="true"
                    />
                  </Button>
                  <Link
                    href={`/preparation/syllabus/${syl.slug}`}
                    onClick={() => recordRecentResource(syl.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                  >
                    <span>View Syllabus</span>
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
