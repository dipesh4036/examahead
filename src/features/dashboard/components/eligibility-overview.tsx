"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, HelpCircle, UserCheck, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EligibilityState } from "@/components/shared/status-badges";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { EligibilitySummaryItem } from "@/features/dashboard/types";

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
  summary = [],
  scopedTotalCount = 0,
}: {
  summary?: EligibilitySummaryItem[];
  scopedTotalCount?: number;
}) {
  const { locale, profile } = useDashboard();
  const profileIncomplete = !profile.dob || profile.qualifications.length === 0;

  return (
    <section
      aria-labelledby="eligibility-heading"
      className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 sm:p-5"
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
            ? `${scopedTotalCount} સક્રિય ભરતીઓ પર આધારિત માહિતીપ્રદ અંદાજ (ગેરંટી નથી)`
            : `Informational check across ${scopedTotalCount} active recruitments — verify official PDFs`}
        </p>
      </div>

      <div className="mt-3 flex flex-col divide-y divide-border-subtle">
        {summary.length === 0 ? (
          <p className="py-4 text-xs text-muted-foreground">
            {locale === "gu"
              ? "હાલમાં કોઈ ભરતી રેકોર્ડ ઉપલબ્ધ નથી."
              : "No active recruitments available for eligibility evaluation."}
          </p>
        ) : (
          summary.map((item) => {
            const style = STATE_STYLES[item.state];
            return (
              <Link
                key={item.state}
                href={`/jobs?eligibility=${item.state}`}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-md px-2 py-3 text-left transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {style.icon}
                  <div className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium text-foreground">
                      {locale === "gu" ? item.labelGu : item.label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {locale === "gu" ? item.noteGu : item.note}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={cn(
                      "rounded-md px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums",
                      style.badgeClass
                    )}
                  >
                    {item.count}
                  </span>
                  <ArrowRight
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })
        )}
      </div>

      {profileIncomplete ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-border-subtle bg-secondary/60 px-3 py-2.5 text-xs">
          <span className="text-muted-foreground">
            {locale === "gu"
              ? "સચોટ તપાસ માટે જન્મ તારીખ અને લાયકાત ઉમેરો."
              : "Add date of birth and qualification for personalized checks."}
          </span>
          <Link
            href="/me/profile"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-link hover:underline"
          >
            <UserCheck className="size-3.5" aria-hidden="true" />
            <span>{locale === "gu" ? "પ્રોફાઇલ" : "Update profile"}</span>
          </Link>
        </div>
      ) : null}
    </section>
  );
}
