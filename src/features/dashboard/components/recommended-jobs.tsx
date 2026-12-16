"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  EligibilityBadge,
  RecruitmentStatusBadge,
} from "@/components/shared/status-badges";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type {
  DepartmentCode,
  RecruitmentJobItem,
} from "@/features/dashboard/types";

const DEPARTMENTS: { value: DepartmentCode; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "GPSC", label: "GPSC" },
  { value: "GSSSB", label: "GSSSB" },
  { value: "GPSSB", label: "GPSSB" },
  { value: "OTHER", label: "Other" },
];

export function RecommendedJobs({
  jobs = [],
}: {
  jobs?: RecruitmentJobItem[];
}) {
  const {
    locale,
    departmentFilter,
    setDepartmentFilter,
    bookmarkedIds,
    toggleBookmark,
  } = useDashboard();

  const filteredJobs = jobs.filter((job) => {
    if (departmentFilter !== "ALL" && job.department !== departmentFilter) {
      return false;
    }
    return true;
  });

  return (
    <section
      id="recommended-jobs"
      aria-labelledby="jobs-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-border-subtle pb-3.5 lg:flex-row lg:items-center">
        <div>
          <h2 id="jobs-heading" className="text-base font-semibold text-foreground">
            {locale === "gu" ? "મુખ્ય ભરતીઓ" : "Relevant Recruitments"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "ખુલ્લી ભરતીઓ અને પાત્રતા અનુસાર પ્રાધાન્યક્રમ"
              : "Prioritized by open application status and eligibility check"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DEPARTMENTS.map((dept) => {
            const active = departmentFilter === dept.value;
            return (
              <Button
                key={dept.value}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => setDepartmentFilter(dept.value)}
                aria-pressed={active}
              >
                {dept.label}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col divide-y divide-border-subtle">
        {filteredJobs.length === 0 ? (
          <EmptyState
            title={locale === "gu" ? "કોઈ ભરતી મળી નથી" : "No recruitments in this board"}
            description={
              locale === "gu"
                ? "અન્ય બોર્ડ પસંદ કરો અથવા બધી ભરતીઓ જુઓ."
                : "Select All boards or browse the full Jobs directory."
            }
            actionLabel={departmentFilter !== "ALL" ? "Show All" : undefined}
            onAction={
              departmentFilter !== "ALL"
                ? () => setDepartmentFilter("ALL")
                : undefined
            }
            className="border-0 p-3"
          />
        ) : (
          filteredJobs.map((job) => {
            const isSaved = bookmarkedIds.includes(job.id);
            const hasUnknownMeta =
              job.vacancies === null ||
              job.salary === null ||
              job.qualification === null ||
              job.lastDate === null;

            return (
              <article
                key={job.id}
                className="flex flex-col gap-2.5 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral">{job.department}</Badge>
                    {job.status ? <RecruitmentStatusBadge status={job.status} /> : null}
                    <EligibilityBadge state={job.eligibility} />
                    {job.adNumber ? (
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {job.adNumber}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 flex-col gap-1">
                    <Link
                      href={`/jobs/${job.slug}`}
                      className="text-sm font-semibold text-foreground hover:text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {locale === "gu" ? job.titleGu : job.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {job.vacancies !== null ? (
                        <span>
                          <strong className="font-mono font-medium text-foreground tabular-nums">
                            {job.vacancies}
                          </strong>{" "}
                          {locale === "gu" ? "જગ્યાઓ" : "vacancies"}
                        </span>
                      ) : null}
                      {job.lastDate ? (
                        <span>
                          {locale === "gu" ? "અંતિમ તારીખ: " : "Deadline: "}
                          <strong className="font-mono font-medium text-foreground tabular-nums">
                            {job.lastDate}
                          </strong>
                        </span>
                      ) : null}
                      {job.salary ? (
                        <span>{job.salary}</span>
                      ) : null}
                      {job.qualification ? (
                        <span>{locale === "gu" ? job.qualificationGu ?? job.qualification : job.qualification}</span>
                      ) : null}
                    </div>

                    {hasUnknownMeta ? (
                      <p className="text-[11px] text-muted-foreground">
                        {locale === "gu"
                          ? "અધૂરી વિગતો સત્તાવાર PDF માંથી ચકાસો."
                          : "Remaining vacancy, salary, or date fields pending official PDF verification."}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => toggleBookmark(job.id)}
                      aria-label={isSaved ? "Remove bookmark" : "Save job"}
                      aria-pressed={isSaved}
                      className="min-h-11 min-w-11 md:min-h-9 md:min-w-9"
                    >
                      <Bookmark
                        className={cn(
                          "size-4",
                          isSaved && "fill-brass text-brass-text"
                        )}
                        aria-hidden="true"
                      />
                    </Button>
                    <a
                      href={job.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${locale === "gu" ? "સત્તાવાર" : "Source"}: ${job.title}`}
                      className="inline-flex min-h-11 items-center gap-1 rounded-md border border-control-border/60 bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9"
                    >
                      <span>{locale === "gu" ? "સત્તાવાર" : "Source"}</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                    <Link
                      href={`/jobs/${job.slug}`}
                      className="inline-flex min-h-11 items-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9"
                    >
                      <span>{locale === "gu" ? "વિગતો" : "Details"}</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      <div className="flex justify-end border-t border-border-subtle pt-3">
        <Link
          href="/jobs"
          className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-link hover:underline"
        >
          <span>{locale === "gu" ? "બધી ભરતીઓ જુઓ" : "Browse all recruitments"}</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
