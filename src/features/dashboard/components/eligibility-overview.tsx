"use client";

import * as React from "react";
import { ArrowRight, CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EligibilityState } from "@/components/shared/status-badges";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { EligibilitySummaryItem } from "@/features/dashboard/types";

const DEFAULT_SUMMARY: EligibilitySummaryItem[] = [
  {
    state: "eligible",
    label: "Eligible",
    labelGu: "પાત્ર",
    count: 0,
    note: "Known mandatory criteria satisfied",
    noteGu: "જાણીતી ફરજિયાત શરતો પૂર્ણ",
  },
  {
    state: "needs_verification",
    label: "Needs Verification",
    labelGu: "ચકાસણી જરૂરી",
    count: 0,
    note: "Complete profile or verify official PDF",
    noteGu: "પ્રોફાઇલ પૂર્ણ કરો અથવા સત્તાવાર PDF તપાસો",
  },
  {
    state: "not_eligible",
    label: "Not Eligible",
    labelGu: "અપાત્ર",
    count: 0,
    note: "Unmet mandatory age or degree rule",
    noteGu: "વય અથવા ડિગ્રીની શરત પૂર્ણ નથી",
  },
];

const STATE_STYLES: Record<
  EligibilityState,
  { icon: React.ReactNode; badgeClass: string }
> = {
  eligible: {
    icon: <CheckCircle2 className="size-4 text-success-foreground" aria-hidden="true" />,
    badgeClass: "bg-success text-success-foreground",
  },
  needs_verification: {
    icon: <HelpCircle className="size-4 text-warning-foreground" aria-hidden="true" />,
    badgeClass: "bg-warning text-warning-foreground",
  },
  not_eligible: {
    icon: <XCircle className="size-4 text-danger-foreground" aria-hidden="true" />,
    badgeClass: "bg-danger text-danger-foreground",
  },
};

export function EligibilityOverview({
  summary = DEFAULT_SUMMARY,
}: {
  summary?: EligibilitySummaryItem[];
}) {
  const { locale, eligibilityFilter, setEligibilityFilter, setSavedOnly } =
    useDashboard();

  const handleOpenFiltered = (state: EligibilityState) => {
    setSavedOnly(false);
    setEligibilityFilter(eligibilityFilter === state ? "ALL" : state);
    document
      .querySelector("#recommended-jobs")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      aria-labelledby="eligibility-heading"
      className="flex flex-col justify-between rounded-lg border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-0.5 border-b border-border-subtle pb-3.5">
        <h2
          id="eligibility-heading"
          className="text-base font-semibold text-foreground"
        >
          {locale === "gu" ? "પાત્રતા ઝાંખી" : "Eligibility Overview"}
        </h2>
        <p className="text-xs text-muted-foreground">
          {locale === "gu"
            ? "પ્રોફાઇલ આધારિત માહિતીપ્રદ અંદાજ (ગેરંટી નથી)"
            : "Informational estimate from profile — not guaranteed eligibility"}
        </p>
      </div>

      <div className="mt-3.5 flex flex-col divide-y divide-border-subtle">
        {summary.map((item) => {
          const style = STATE_STYLES[item.state];
          const isSelected = eligibilityFilter === item.state;
          return (
            <button
              key={item.state}
              type="button"
              onClick={() => handleOpenFiltered(item.state)}
              aria-pressed={isSelected}
              className={cn(
                "group flex items-center justify-between gap-3 py-3 text-left transition-colors first:pt-1 last:pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm",
                isSelected && "bg-accent/60 px-2 -mx-2"
              )}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span className={cn("mt-0.5 rounded-sm p-1", style.badgeClass)}>
                  {style.icon}
                </span>
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold text-foreground">
                    {locale === "gu" ? item.labelGu : item.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {locale === "gu" ? item.noteGu : item.note}
                  </span>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-2">
                <span className="font-mono text-base font-semibold text-foreground tabular-nums">
                  {item.count}
                </span>
                <ArrowRight
                  className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
