"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";

const APPLICATION_STAGES = [
  {
    stage: "applied",
    label: "Applied",
    labelGu: "અરજી કરેલ",
  },
  {
    stage: "exam_upcoming",
    label: "Upcoming Exam",
    labelGu: "આગામી પરીક્ષા",
  },
  {
    stage: "exam_completed",
    label: "Completed",
    labelGu: "પૂર્ણ",
  },
  {
    stage: "awaiting_result",
    label: "Awaiting Result",
    labelGu: "પરિણામ બાકી",
  },
] as const;

export function ApplicationsOverview() {
  const { locale, applications } = useDashboard();

  return (
    <section
      id="my-applications"
      aria-labelledby="applications-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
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
              : "Self-tracked application stages"}
          </p>
        </div>
        <Link
          href="/me/applications"
          className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-link hover:underline"
        >
          <span>{locale === "gu" ? "ટ્રેકર" : "Open tracker"}</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {applications.length === 0 ? (
        <p className="py-2 text-xs text-muted-foreground">
          {locale === "gu"
            ? "હજુ સુધી કોઈ અરજી ઉમેરવામાં આવી નથી. ભરતી વિગતોમાંથી અરજી ટ્રેક કરો."
            : "No tracked applications yet. Mark a recruitment on Job Details to track stages."}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {APPLICATION_STAGES.map((item) => {
            const count = applications.filter((a) => a.stage === item.stage).length;
            return (
              <Link
                key={item.stage}
                href="/me/applications"
                className="flex flex-col justify-between gap-1 rounded-md border border-border-subtle bg-background p-3 transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="text-xs font-medium text-muted-foreground">
                  {locale === "gu" ? item.labelGu : item.label}
                </span>
                <span className="font-mono text-xl font-semibold text-foreground tabular-nums">
                  {count}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
