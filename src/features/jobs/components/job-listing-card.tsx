"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DataTrustBadge,
  EligibilityBadge,
  RecruitmentStatusBadge,
} from "@/components/shared/status-badges";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import type { DashboardLocale } from "@/features/dashboard/types";
import type { Recruitment } from "@/features/jobs/types";

interface JobListingCardProps {
  job: Recruitment;
  locale: DashboardLocale;
  view: "list" | "grid";
  bookmarked: boolean;
  isAuthenticated: boolean;
  onToggleBookmark: () => void;
}

function isKnownText(value: string | null | undefined, fallbacks: string[]): boolean {
  if (!value) return false;
  const norm = value.trim().toLowerCase();
  if (!norm) return false;
  return !fallbacks.some((f) => norm === f || norm.startsWith(f));
}

export function JobListingCard({
  job,
  locale,
  view,
  bookmarked,
  isAuthenticated,
  onToggleBookmark,
}: JobListingCardProps) {
  const title = locale === "gu" ? job.titleGu : job.title;
  const qual = locale === "gu" ? job.qualificationShortGu : job.qualificationShort;

  const hasKnownVacancies = job.vacancies.total !== null;
  const hasKnownSalary = isKnownText(job.salary.displayLabel, [
    "as per official notification",
    "not specified",
    "not published",
  ]);
  const hasKnownQual = isKnownText(qual, [
    "verify official notification",
    "not specified",
  ]);
  const hasKnownAge =
    job.eligibility.ageMin !== null || job.eligibility.ageMaxGeneral !== null;

  const ageLabel =
    job.eligibility.ageMin !== null && job.eligibility.ageMaxGeneral !== null
      ? `${job.eligibility.ageMin}–${job.eligibility.ageMaxGeneral} yrs`
      : job.eligibility.ageMaxGeneral !== null
        ? `Up to ${job.eligibility.ageMaxGeneral} yrs`
        : null;

  const missingCount =
    (hasKnownSalary ? 0 : 1) + (hasKnownQual ? 0 : 1) + (hasKnownAge ? 0 : 1);

  const deadlineLabel =
    job.dates.daysRemaining !== null && job.dates.daysRemaining >= 0
      ? job.dates.daysRemaining === 0
        ? locale === "gu"
          ? "આજે છેલ્લો દિવસ"
          : "Due today"
        : locale === "gu"
          ? `${job.dates.daysRemaining} દિવસ બાકી`
          : `${job.dates.daysRemaining}d left`
      : job.status === "closed"
        ? locale === "gu"
          ? "બંધ"
          : "Closed"
        : locale === "gu"
          ? "જાહેર નથી"
          : "Unannounced";

  const isUrgent =
    job.status !== "closed" &&
    job.dates.daysRemaining !== null &&
    job.dates.daysRemaining >= 0 &&
    job.dates.daysRemaining <= 7;

  return (
    <article
      className={cn(
        "flex flex-col justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/40",
        view === "list" && "lg:flex-row lg:items-center lg:gap-5",
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="neutral">{job.authorityShort}</Badge>
          {job.publishedIso ? (
            <span className="text-xs text-muted-foreground tabular-nums">
              {locale === "gu" ? "પ્રકાશિત: " : "Published: "}
              {job.publishedIso}
            </span>
          ) : null}
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {job.adNumber}
          </span>
          <RecruitmentStatusBadge status={job.status} />
          {isAuthenticated ? (
            <EligibilityBadge state={job.eligibility.overallStatus} />
          ) : (
            <DataTrustBadge
              state={job.verificationStatus === "verified" ? "verified" : "extracted"}
            />
          )}
        </div>

        <Link
          href={`/jobs/${job.slug}`}
          className={cn(
            "text-base font-semibold text-foreground hover:text-primary hover:underline active:opacity-80 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm",
            locale === "gu" ? "leading-[1.7]" : "leading-snug",
          )}
        >
          {title}
        </Link>

        <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <div className="flex items-baseline gap-1.5">
            <dt>{locale === "gu" ? "જગ્યા:" : "Vacancies:"}</dt>
            <dd className="font-mono font-semibold text-foreground tabular-nums">
              {hasKnownVacancies
                ? job.vacancies.total!.toLocaleString("en-IN")
                : locale === "gu"
                  ? "જાહેર નથી"
                  : "Not published"}
            </dd>
          </div>
          <div className="flex items-baseline gap-1.5">
            <dt>{locale === "gu" ? "છેલ્લી તારીખ:" : "Deadline:"}</dt>
            <dd className="font-mono font-medium text-foreground tabular-nums">
              {job.dates.applicationDeadline.label ??
                (locale === "gu" ? "જાહેર નથી" : "Not announced")}
            </dd>
          </div>
          {hasKnownSalary ? (
            <div className="flex items-baseline gap-1.5">
              <dt>{locale === "gu" ? "પગાર:" : "Salary:"}</dt>
              <dd className="font-mono font-medium text-foreground tabular-nums">
                {job.salary.displayLabel}
              </dd>
            </div>
          ) : null}
          {ageLabel ? (
            <div className="flex items-baseline gap-1.5">
              <dt>{locale === "gu" ? "વય:" : "Age:"}</dt>
              <dd className="font-mono font-medium text-foreground tabular-nums">
                {ageLabel}
              </dd>
            </div>
          ) : null}
          {hasKnownQual ? (
            <div className="flex items-baseline gap-1.5">
              <dt>{locale === "gu" ? "લાયકાત:" : "Qualification:"}</dt>
              <dd className="font-medium text-foreground">{qual}</dd>
            </div>
          ) : null}
        </dl>

        {missingCount > 0 ? (
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "પગાર, વય મર્યાદા અને લાયકાત સત્તાવાર જાહેરાતમાં ચકાસો."
              : "Verify salary, age limit, and qualification in official notification."}
          </p>
        ) : null}
      </div>

      <div
        className={cn(
          "flex shrink-0 items-center justify-between gap-2 border-t border-border-subtle pt-2.5",
          view === "list" && "lg:flex-col lg:items-end lg:border-t-0 lg:pt-0",
        )}
      >
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
            isUrgent
              ? "bg-warning text-warning-foreground"
              : "bg-secondary text-foreground",
          )}
        >
          <Clock className="size-3" aria-hidden="true" />
          <span>{deadlineLabel}</span>
        </span>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 sm:size-9"
            aria-pressed={bookmarked}
            aria-label={
              bookmarked ? `Remove bookmark for ${title}` : `Bookmark ${title}`
            }
            onClick={onToggleBookmark}
          >
            <Bookmark
              className={cn("size-4", bookmarked && "fill-primary text-primary")}
              aria-hidden="true"
            />
          </Button>
          <Link
            href={`/jobs/${job.slug}`}
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9 sm:h-9"
          >
            {locale === "gu" ? "વિગતો જુઓ" : "View details"}
          </Link>
        </div>
      </div>
    </article>
  );
}
