"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Clock, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/reui/badge";
import { EmptyState } from "@/components/shared/state-panels";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { DeadlineItem } from "@/features/dashboard/types";

const KIND_LABELS = {
  en: { application: "Application", fee: "Fee", exam: "Exam" },
  gu: { application: "અરજી", fee: "ફી", exam: "પરીક્ષા" },
} as const;

export function UpcomingDeadlinesPanel({
  deadlines = [],
}: {
  deadlines?: DeadlineItem[];
}) {
  const { locale } = useDashboard();

  return (
    <section
      aria-labelledby="deadlines-heading"
      className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-3.5">
        <div className="flex flex-col gap-0.5">
          <h2
            id="deadlines-heading"
            className="text-base font-semibold text-foreground"
          >
            {locale === "gu" ? "છેલ્લી તારીખ નજીક" : "Closing Soon"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "આગામી 7 દિવસમાં બંધ થતી ખુલ્લી અરજીઓ (IST)"
              : "Open applications closing within 7 days (IST)"}
          </p>
        </div>
        <Badge variant="neutral" className="font-mono tabular-nums">
          <Clock className="size-3" aria-hidden="true" />
          <span>IST</span>
        </Badge>
      </div>

      <div className="mt-3 flex flex-col divide-y divide-border-subtle">
        {deadlines.length === 0 ? (
          <EmptyState
            title={
              locale === "gu"
                ? "કોઈ આગામી અંતિમ તારીખ નથી"
                : "No upcoming deadlines"
            }
            description={
              locale === "gu"
                ? "હાલમાં કોઈ ખુલ્લી અરજીની અંતિમ તારીખ નોંધાયેલ નથી."
                : "No active application deadlines with confirmed IST dates are currently open."
            }
            className="border-0 p-3"
          />
        ) : (
          deadlines.slice(0, 3).map((item) => {
            const remainingLabel =
              item.daysRemaining === 0
                ? locale === "gu"
                  ? "આજે અંતિમ"
                  : "Due today"
                : locale === "gu"
                  ? `${item.daysRemaining} દિવસ બાકી`
                  : `${item.daysRemaining}d left`;

            return (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={item.urgent ? "warning" : "neutral"}>
                      {KIND_LABELS[locale][item.kind]}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {item.authority} {item.adNumber}
                    </span>
                  </div>

                  <Link
                    href={`/jobs/${item.slug}`}
                    className="inline-flex min-h-6 items-center gap-1 rounded-sm text-sm font-medium text-foreground hover:text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="line-clamp-2">
                      {locale === "gu" ? item.titleGu : item.title}
                    </span>
                  </Link>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="font-mono tabular-nums">
                      {locale === "gu" ? item.dueDateLabelGu : item.dueDateLabel}
                    </span>
                    <a
                      href={item.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 font-medium text-link hover:underline"
                    >
                      <span>{locale === "gu" ? "સત્તાવાર લિંક" : "Official portal"}</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
                      item.urgent
                        ? "bg-warning text-warning-foreground"
                        : "bg-secondary text-secondary-foreground"
                    )}
                  >
                    {remainingLabel}
                  </span>
                  <Link
                    href={`/jobs/${item.slug}`}
                    aria-label={`${locale === "gu" ? "વિગતો" : "Details"}: ${item.title}`}
                    className="inline-flex min-h-8 items-center gap-0.5 text-xs font-medium text-link hover:underline"
                  >
                    <span>{locale === "gu" ? "વિગતો" : "Details"}</span>
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>

      {deadlines.length > 3 ? (
        <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-3 text-xs">
          <span className="text-muted-foreground">
            Showing <span className="font-mono tabular-nums">3</span> of{" "}
            <span className="font-mono tabular-nums">{deadlines.length}</span>
          </span>
          <Link
            href="/jobs?tab=closing_soon&sort=closing_soon"
            className="inline-flex min-h-8 items-center gap-1 font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <span>
              {locale === "gu"
                ? "બધી નજીકની અંતિમ તારીખો"
                : "View all closing"}
            </span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </section>
  );
}
