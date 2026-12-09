"use client";

import * as React from "react";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";

const APPLICATION_STAGES = [
  {
    stage: "applied",
    label: "Applied",
    labelGu: "અરજી કરેલ",
    note: "Submitted on portal",
    noteGu: "પોર્ટલ પર સબમિટ",
  },
  {
    stage: "exam_upcoming",
    label: "Upcoming Exam",
    labelGu: "આગામી પરીક્ષા",
    note: "Scheduled exam stage",
    noteGu: "આયોજિત પરીક્ષા",
  },
  {
    stage: "exam_completed",
    label: "Completed",
    labelGu: "પૂર્ણ",
    note: "Written stage done",
    noteGu: "લેખિત પરીક્ષા પૂર્ણ",
  },
  {
    stage: "awaiting_result",
    label: "Awaiting Result",
    labelGu: "પરિણામ બાકી",
    note: "Pending merit list",
    noteGu: "મેરિટ લિસ્ટ બાકી",
  },
] as const;

export function ApplicationsOverview() {
  const { locale, applications, appliedIds } = useDashboard();

  return (
    <section
      id="my-applications"
      aria-labelledby="applications-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3.5">
        <div>
          <h2
            id="applications-heading"
            className="text-base font-semibold text-foreground"
          >
            {locale === "gu" ? "મારી અરજીઓ" : "My Applications"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "સ્વયં-નોંધેલ અરજીઓની સ્થિતિ"
              : "Self-tracked application stages (synced with Job Details)"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {APPLICATION_STAGES.map((item) => {
          const displayCount =
            item.stage === "applied"
              ? Math.max(
                  appliedIds.length,
                  applications.filter((a) => a.stage === "applied").length,
                )
              : applications.filter((a) => a.stage === item.stage).length;
          return (
            <div
              key={item.stage}
              className="flex flex-col justify-between gap-1.5 rounded-md border border-border-subtle bg-background p-3.5"
            >
              <span className="text-xs font-medium text-muted-foreground">
                {locale === "gu" ? item.labelGu : item.label}
              </span>
              <span className="font-mono text-2xl font-semibold text-foreground tabular-nums">
                {displayCount}
              </span>
              <span className="text-[11px] leading-snug text-muted-foreground">
                {locale === "gu" ? item.noteGu : item.note}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
