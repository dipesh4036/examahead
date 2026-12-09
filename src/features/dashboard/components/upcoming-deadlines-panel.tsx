"use client";

import * as React from "react";
import { ArrowUpRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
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
  const { locale, setSelectedJobId } = useDashboard();

  return (
    <section
      aria-labelledby="deadlines-heading"
      className="flex flex-col justify-between rounded-lg border border-[#263C30] bg-[#263C30] p-5 text-[#F5F3E8] dark:border-[#2C3B32] dark:bg-[#182820]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#F5F3E8]/15 pb-3.5">
        <div className="flex flex-col gap-0.5">
          <h2
            id="deadlines-heading"
            className="text-base font-semibold text-[#F5F3E8]"
          >
            {locale === "gu" ? "આગામી અંતિમ તારીખો" : "Upcoming Deadlines"}
          </h2>
          <p className="text-xs text-[#D4D9CC]">
            {locale === "gu"
              ? "તાત્કાલિક અરજી, ફી અને પરીક્ષાની તારીખો"
              : "Urgent application, fee, and exam dates"}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md border border-[#B59B62]/50 bg-[#B59B62]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[#E8D5A7]">
          <Clock className="size-3" aria-hidden="true" />
          <span>IST</span>
        </span>
      </div>

      <div className="mt-3.5 flex flex-col divide-y divide-[#F5F3E8]/12">
        {deadlines.length === 0 ? (
          <p className="py-4 text-xs text-[#D4D9CC]">
            {locale === "gu"
              ? "હાલમાં કોઈ તાત્કાલિક અંતિમ તારીખ ઉપલબ્ધ નથી."
              : "No upcoming deadlines recorded yet."}
          </p>
        ) : (
        deadlines.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "inline-flex rounded-sm px-1.5 py-0.5 text-[11px] font-medium",
                    item.urgent
                      ? "bg-[#B59B62] text-[#151E19]"
                      : "bg-[#F5F3E8]/12 text-[#ECEAE0]"
                  )}
                >
                  {KIND_LABELS[locale][item.kind]}
                </span>
                <span className="font-mono text-[11px] text-[#D4D9CC] tabular-nums">
                  {item.authority} {item.adNumber}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedJobId(item.targetJobId)}
                className="group inline-flex items-center gap-1 text-left text-sm font-medium text-[#F5F3E8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B59B62] rounded-sm"
              >
                <span className="line-clamp-1">
                  {locale === "gu" ? item.titleGu : item.title}
                </span>
                <ArrowUpRight
                  className="size-3.5 shrink-0 text-[#B59B62] transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>

              <span className="font-mono text-xs text-[#D4D9CC] tabular-nums">
                {locale === "gu" ? item.dueDateLabelGu : item.dueDateLabel}
              </span>
            </div>

            <div className="shrink-0 text-right">
              <span
                className={cn(
                  "font-mono text-xs font-semibold tabular-nums",
                  item.urgent ? "text-[#E8D5A7]" : "text-[#D4D9CC]"
                )}
              >
                {item.daysRemaining}d left
              </span>
            </div>
          </div>
        ))
        )}
      </div>
    </section>
  );
}
