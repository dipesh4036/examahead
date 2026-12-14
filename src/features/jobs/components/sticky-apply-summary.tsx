"use client";

import * as React from "react";
import { Bookmark, CheckCircle2, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { EligibilityBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import type { DashboardLocale } from "@/features/dashboard/types";
import type { Recruitment } from "@/features/jobs/types";

interface StickyApplySummaryProps {
  job: Recruitment;
  locale: DashboardLocale;
  bookmarked: boolean;
  applied: boolean;
  onToggleBookmark: () => void;
  onToggleApplied: () => void;
}

export function StickyApplySummary({
  job,
  locale,
  bookmarked,
  applied,
  onToggleBookmark,
  onToggleApplied,
}: StickyApplySummaryProps) {
  const isClosed = job.status === "closed";

  return (
    <>
      {/* Desktop Sticky Right-Side Summary */}
      <aside
        aria-label="Application summary"
        className="hidden lg:block lg:col-span-4"
      >
        <div className="sticky top-22 flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <span className="text-sm font-semibold text-foreground">
              {locale === "gu" ? "અરજી સારાંશ" : "Application Summary"}
            </span>
            <EligibilityBadge state={job.eligibility.overallStatus} />
          </div>

          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-xs text-muted-foreground">Deadline</dt>
              <dd className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {job.dates.applicationDeadline.label ?? "Not announced"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-xs text-muted-foreground">Vacancies</dt>
              <dd className="font-mono text-sm font-semibold text-foreground tabular-nums">
                {job.vacancies.total !== null
                  ? job.vacancies.total.toLocaleString("en-IN")
                  : "Not published"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-xs text-muted-foreground">Application fee</dt>
              <dd className="text-right text-xs font-medium text-foreground">
                {job.fees.generalFee}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-2 border-t border-border-subtle pt-4">
            <a
              href={job.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isClosed
                  ? "bg-secondary text-secondary-foreground hover:bg-muted"
                  : "bg-primary text-primary-foreground hover:bg-primary-hover"
              )}
            >
              <span>
                {isClosed
                  ? "View Official Portal"
                  : locale === "gu"
                    ? "સત્તાવાર પોર્ટલ પર અરજી કરો"
                    : "Apply on Official Portal"}
              </span>
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="default"
                aria-pressed={bookmarked}
                onClick={onToggleBookmark}
              >
                <Bookmark
                  className={cn("size-4", bookmarked && "fill-primary text-primary")}
                  aria-hidden="true"
                />
                <span>{bookmarked ? "Saved" : "Save Job"}</span>
              </Button>

              <Button
                type="button"
                variant={applied ? "secondary" : "outline"}
                size="default"
                aria-pressed={applied}
                onClick={onToggleApplied}
              >
                <CheckCircle2
                  className={cn("size-4", applied && "text-success-foreground")}
                  aria-hidden="true"
                />
                <span>{applied ? "Applied" : "Mark Applied"}</span>
              </Button>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            ExamAhead does not submit applications. Clicking Apply redirects you to the official government portal ({job.authorityShort}).
          </p>
        </div>
      </aside>

      {/* Mobile Compact Sticky Action Bar above bottom navigation */}
      <div className="fixed inset-x-0 bottom-14 z-30 flex items-center justify-between gap-2 border-t border-border bg-card/95 px-4 py-2.5 backdrop-blur-xs md:hidden">
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-mono text-[11px] font-semibold text-foreground tabular-nums">
            {job.dates.applicationDeadline.label ?? "Unannounced"}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {job.vacancies.total !== null
              ? `${job.vacancies.total.toLocaleString("en-IN")} posts`
              : "Vacancies not published"}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-pressed={bookmarked}
            aria-label={bookmarked ? "Remove saved job" : "Save job"}
            onClick={onToggleBookmark}
          >
            <Bookmark
              className={cn("size-4", bookmarked && "fill-primary text-primary")}
              aria-hidden="true"
            />
          </Button>
          <Button
            type="button"
            variant={applied ? "secondary" : "outline"}
            size="sm"
            aria-pressed={applied}
            onClick={onToggleApplied}
          >
            {applied ? "Applied" : "Mark Applied"}
          </Button>
          <a
            href={job.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground"
          >
            <span>Apply</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </>
  );
}
