"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  EligibilityBadge,
  RecruitmentStatusBadge,
} from "@/components/shared/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DashboardLocale } from "@/features/dashboard/types";
import type { Recruitment } from "@/features/jobs/types";

interface JobListingCardProps {
  job: Recruitment;
  locale: DashboardLocale;
  view: "list" | "grid";
  bookmarked: boolean;
  onToggleBookmark: () => void;
}

export function JobListingCard({
  job,
  locale,
  view,
  bookmarked,
  onToggleBookmark,
}: JobListingCardProps) {
  const title = locale === "gu" ? job.titleGu : job.title;
  const qual = locale === "gu" ? job.qualificationShortGu : job.qualificationShort;
  const ageRange =
    job.eligibility.ageMin !== null && job.eligibility.ageMaxGeneral !== null
      ? `${job.eligibility.ageMin}–${job.eligibility.ageMaxGeneral} yrs`
      : job.eligibility.ageMaxGeneral !== null
        ? `Up to ${job.eligibility.ageMaxGeneral} yrs`
        : "Not announced";

  return (
    <article
      className={cn(
        "flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/40",
        view === "list" && "lg:flex-row lg:items-center"
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{job.authorityShort}</Badge>
          <RecruitmentStatusBadge status={job.status} />
          <EligibilityBadge state={job.eligibility.overallStatus} />
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {job.adNumber}
          </span>
        </div>

        <Link
          href={`/jobs/${job.slug}`}
          className="text-base font-semibold leading-snug text-foreground hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          {title}
        </Link>

        <p className="text-xs text-muted-foreground">
          {job.authority}
          {job.jobClass !== null ? ` — Class ${job.jobClass}` : ""}
        </p>

        <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border-subtle pt-3 text-xs sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <dt className="text-muted-foreground">Vacancies</dt>
            <dd className="font-mono font-semibold text-foreground tabular-nums">
              {job.vacancies.total !== null
                ? job.vacancies.total.toLocaleString("en-IN")
                : "Not published"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Salary</dt>
            <dd className="font-mono font-medium text-foreground tabular-nums">
              {job.salary.displayLabel}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Age limit</dt>
            <dd className="font-mono font-medium text-foreground tabular-nums">
              {ageRange}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Deadline</dt>
            <dd className="font-mono font-medium text-foreground tabular-nums">
              {job.dates.applicationDeadline.label ?? "Not announced"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Qualification</dt>
            <dd className="truncate font-medium text-foreground" title={qual}>
              {qual}
            </dd>
          </div>
        </dl>
      </div>

      <div
        className={cn(
          "flex shrink-0 items-center justify-between gap-2 border-t border-border-subtle pt-3",
          view === "list" && "lg:flex-col lg:items-end lg:border-t-0 lg:pt-0"
        )}
      >
        {job.dates.daysRemaining !== null ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
              job.dates.daysRemaining <= 7
                ? "bg-warning text-warning-foreground"
                : "bg-secondary text-foreground"
            )}
          >
            <Clock className="size-3" aria-hidden="true" />
            <span>{job.dates.daysRemaining}d left</span>
          </span>
        ) : (
          <span className="font-mono text-xs text-muted-foreground">
            {job.status === "closed" ? "Closed" : "Unannounced"}
          </span>
        )}

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-pressed={bookmarked}
            aria-label={bookmarked ? `Remove bookmark for ${title}` : `Bookmark ${title}`}
            onClick={onToggleBookmark}
          >
            <Bookmark
              className={cn("size-4", bookmarked && "fill-primary text-primary")}
              aria-hidden="true"
            />
          </Button>
          <Link
            href={`/jobs/${job.slug}`}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{locale === "gu" ? "વિગતો" : "Details"}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
