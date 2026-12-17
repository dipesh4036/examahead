"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState, ErrorState } from "@/components/shared/state-panels";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { RankedNewRecruitment } from "@/features/dashboard/utils/home-feed";
import type { FeedStatus } from "@/features/dashboard/types";

export function NewRecruitments({
  status = "ready",
  items = [],
}: {
  status?: FeedStatus;
  items?: RankedNewRecruitment[];
}) {
  const { locale, bookmarkedIds, toggleBookmark } = useDashboard();
  const gu = locale === "gu";

  return (
    <section
      id="new-recruitments"
      aria-labelledby="new-recruitments-heading"
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
        <div>
          <h2
            id="new-recruitments-heading"
            className="text-base font-semibold text-foreground sm:text-lg"
          >
            {gu ? "નવી ભરતીઓ" : "New Recruitments"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {gu
              ? "સત્તાવાર પ્રકાશન તારીખ મુજબ નવીનતમ સરકારી ભરતીઓ"
              : "Newest government recruitments ordered by official publication date"}
          </p>
        </div>

        <Link
          href="/jobs"
          className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-semibold text-link transition-colors hover:bg-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>{gu ? "બધી ભરતીઓ" : "View all"}</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {status === "error" ? (
        <ErrorState
          title={gu ? "ભરતીઓ લોડ થઈ શકી નથી" : "Unable to load new recruitments"}
          description={
            gu
              ? "ડેટાબેઝ કનેક્શન ઉપલબ્ધ નથી. કૃપા કરીને થોડીવારમાં ફરી પ્રયાસ કરો."
              : "The recruitment feed is temporarily unavailable. Browse the Jobs directory or try again."
          }
          className="border-0 p-3"
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={gu ? "હાલમાં કોઈ નવી ભરતી નથી" : "No active new recruitments"}
          description={
            gu
              ? "સંપૂર્ણ ભરતી સૂચિ જોવા માટે Jobs વિભાગ તપાસો."
              : "Check the full Jobs directory for all open and upcoming notices."
          }
          className="border-0 p-3"
        />
      ) : (
        <div className="flex flex-col divide-y divide-border-subtle">
          {items.map((job) => {
            const isSaved = bookmarkedIds.includes(job.id);
            const pubLabel = gu ? job.publication.labelGu : job.publication.labelEn;
            const pubDate = gu
              ? job.publication.dateLabelGu
              : job.publication.dateLabelEn;

            return (
              <article
                key={job.id}
                className="flex flex-col gap-2 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">{job.authorityShort}</Badge>
                  {job.publication.isNew ? (
                    <Badge variant="teal">{gu ? "નવું" : "NEW"}</Badge>
                  ) : null}
                  {job.adNumber && job.adNumber !== "Not announced" ? (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {job.adNumber}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <Link
                      href={`/jobs/${job.slug}`}
                      className="text-[15px] leading-snug font-semibold text-foreground transition-colors hover:text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base"
                    >
                      {gu ? job.titleGu : job.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        <span className="font-medium text-foreground">
                          {pubLabel}:
                        </span>{" "}
                        <span className="tabular-nums">
                          {pubDate ??
                            (gu ? "ઉપલબ્ધ નથી" : "Not available")}
                        </span>
                      </span>

                      <span>
                        <span className="font-medium text-foreground">
                          {gu ? "અંતિમ તારીખ:" : "Last date:"}
                        </span>{" "}
                        <span className="tabular-nums">
                          {job.applicationCloseLabel ??
                            (gu
                              ? "જાહેર નથી (સત્તાવાર નોટિસ તપાસો)"
                              : "Not announced")}
                        </span>
                      </span>

                      {job.vacanciesTotal !== null ? (
                        <span className="tabular-nums">
                          {job.vacanciesTotal} {gu ? "જગ્યાઓ" : "vacancies"}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      aria-pressed={isSaved}
                      aria-label={
                        isSaved
                          ? gu
                            ? `સાચવેલમાંથી દૂર કરો: ${job.titleGu}`
                            : `Remove bookmark: ${job.title}`
                          : gu
                            ? `સાચવો: ${job.titleGu}`
                            : `Bookmark: ${job.title}`
                      }
                      onClick={() => toggleBookmark(job.id)}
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
                      href={`/jobs/${job.slug}`}
                      className="inline-flex min-h-9 items-center gap-1 rounded-md border border-control-border/60 bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>{gu ? "વિગતો" : "Details"}</span>
                    </Link>

                    <a
                      href={job.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>{gu ? "સત્તાવાર" : "Source"}</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
