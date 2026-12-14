"use client";

import * as React from "react";
import { Bookmark, CheckCircle2, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DataTrustBadge,
  EligibilityBadge,
} from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import type { DashboardLocale } from "@/features/dashboard/types";
import type { Recruitment } from "@/features/jobs/types";

interface StickyApplySummaryProps {
  job: Recruitment;
  locale: DashboardLocale;
  bookmarked: boolean;
  applied: boolean;
  isAuthenticated: boolean;
  onToggleBookmark: () => void;
  onToggleApplied: () => void;
}

export function getOfficialActionLabel(
  job: Recruitment,
  locale: DashboardLocale,
): string {
  const isPdf = job.sourceUrl.toLowerCase().includes(".pdf");
  const isClosed = job.status === "closed";
  if (isClosed) {
    return locale === "gu" ? "સત્તાવાર નોટિસ જુઓ" : "View Official Notice";
  }
  if (isPdf) {
    return locale === "gu"
      ? "સત્તાવાર નોટિફિકેશન PDF"
      : "Official Notification PDF";
  }
  return locale === "gu"
    ? "સત્તાવાર પોર્ટલ પર અરજી કરો"
    : "Apply on Official Portal";
}

export function StickyApplySummary({
  job,
  locale,
  bookmarked,
  applied,
  isAuthenticated,
  onToggleBookmark,
  onToggleApplied,
}: StickyApplySummaryProps) {
  const isClosed = job.status === "closed";
  const ctaLabel = getOfficialActionLabel(job, locale);

  return (
    <>
      {/* Desktop Sticky Right-Side Summary */}
      <aside
        aria-label="Application summary"
        className="hidden lg:block lg:col-span-4"
      >
        <div className="sticky top-20 flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <span className="text-sm font-semibold text-foreground">
              {locale === "gu" ? "અરજી સારાંશ" : "Application Summary"}
            </span>
            {isAuthenticated ? (
              <EligibilityBadge state={job.eligibility.overallStatus} />
            ) : (
              <DataTrustBadge
                state={
                  job.verificationStatus === "verified" ? "verified" : "extracted"
                }
              />
            )}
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
                "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isClosed
                  ? "bg-secondary text-secondary-foreground hover:bg-muted"
                  : "bg-primary text-primary-foreground hover:bg-primary-hover",
              )}
            >
              <span>{ctaLabel}</span>
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="default"
                aria-pressed={isAuthenticated ? bookmarked : undefined}
                onClick={onToggleBookmark}
              >
                <Bookmark
                  className={cn(
                    "size-4",
                    isAuthenticated && bookmarked && "fill-primary text-primary",
                  )}
                  aria-hidden="true"
                />
                <span>
                  {isAuthenticated
                    ? bookmarked
                      ? "Saved"
                      : "Save Job"
                    : "Sign in to Save"}
                </span>
              </Button>

              <Button
                type="button"
                variant={isAuthenticated && applied ? "secondary" : "outline"}
                size="default"
                aria-pressed={isAuthenticated ? applied : undefined}
                onClick={onToggleApplied}
              >
                <CheckCircle2
                  className={cn(
                    "size-4",
                    isAuthenticated && applied && "text-success-foreground",
                  )}
                  aria-hidden="true"
                />
                <span>
                  {isAuthenticated
                    ? applied
                      ? "Applied"
                      : "Mark Applied"
                    : "Track Status"}
                </span>
              </Button>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            ExamAhead does not submit applications. External links open the official {job.authorityShort} portal or notification.
          </p>
        </div>
      </aside>

      {/* Mobile Compact Sticky Action Bar above bottom navigation */}
      <div className="fixed inset-x-0 bottom-16 z-30 flex items-center justify-between gap-2 border-t border-border bg-card px-4 py-2 md:hidden">
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-mono text-xs font-semibold text-foreground tabular-nums">
            {job.dates.applicationDeadline.label ?? "Unannounced"}
          </span>
          <span className="text-xs text-muted-foreground">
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
            className="min-h-11 min-w-11"
            aria-pressed={isAuthenticated ? bookmarked : undefined}
            aria-label={
              isAuthenticated
                ? bookmarked
                  ? "Remove saved job"
                  : "Save job"
                : "Sign in to save job"
            }
            onClick={onToggleBookmark}
          >
            <Bookmark
              className={cn(
                "size-4",
                isAuthenticated && bookmarked && "fill-primary text-primary",
              )}
              aria-hidden="true"
            />
          </Button>
          <a
            href={job.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isClosed
                ? "bg-secondary text-secondary-foreground"
                : "bg-primary text-primary-foreground",
            )}
          >
            <span>{isClosed ? "Notice" : "Official"}</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </>
  );
}
