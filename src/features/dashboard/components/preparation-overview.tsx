"use client";

import * as React from "react";
import { BookOpen, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { FollowedExamItem } from "@/features/dashboard/types";

export function PreparationOverview({
  exams = [],
}: {
  exams?: FollowedExamItem[];
}) {
  const { locale } = useDashboard();

  return (
    <section
      id="preparation-overview"
      aria-labelledby="prep-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5"
    >
      <div className="border-b border-border-subtle pb-3.5">
        <h2 id="prep-heading" className="text-base font-semibold text-foreground">
          {locale === "gu" ? "તૈયારી અને અભ્યાસક્રમ" : "Preparation Overview"}
        </h2>
        <p className="text-xs text-muted-foreground">
          {locale === "gu"
            ? "અનુસરેલી પરીક્ષાઓ, અભ્યાસક્રમ અને અગાઉના પ્રશ્નપત્રો"
            : "Followed examinations, syllabus shortcuts, and previous question papers"}
        </p>
      </div>

      <div className="flex flex-col divide-y divide-border-subtle">
        {exams.length === 0 ? (
          <p className="py-3 text-xs text-muted-foreground">
            {locale === "gu"
              ? "હજુ સુધી કોઈ પરીક્ષા અનુસરવામાં આવી નથી."
              : "No tracked examinations yet. Visit Exams to follow an exam."}
          </p>
        ) : (
        exams.map((exam) => (
          <div
            key={exam.id}
            className="flex flex-col justify-between gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brass">{exam.authority}</Badge>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {locale === "gu" ? exam.nextMilestoneGu : exam.nextMilestone}
                </span>
              </div>
              <p className="text-sm font-semibold text-foreground">
                {locale === "gu" ? exam.nameGu : exam.name}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm">
                <BookOpen className="size-3.5" aria-hidden="true" />
                <span>{locale === "gu" ? "અભ્યાસક્રમ" : "Syllabus"}</span>
              </Button>
              <Button type="button" variant="outline" size="sm">
                <FileText className="size-3.5" aria-hidden="true" />
                <span>{exam.pyqRange}</span>
              </Button>
            </div>
          </div>
        ))
        )}
      </div>
    </section>
  );
}
