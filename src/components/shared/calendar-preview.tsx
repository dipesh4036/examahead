import * as React from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface CalendarMilestone {
  id: string;
  day: string;
  month: string;
  title: string;
  authority: string;
  category: "application" | "fee" | "exam" | "admit_card";
  timeIst?: string;
}

const CATEGORY_STYLE: Record<
  CalendarMilestone["category"],
  { label: string; variant: "success" | "warning" | "info" | "brass" }
> = {
  application: { label: "Application", variant: "success" },
  fee: { label: "Fee", variant: "warning" },
  exam: { label: "Exam", variant: "info" },
  admit_card: { label: "Admit card", variant: "brass" },
};

export function ExamCalendarList({
  milestones,
  className,
}: {
  milestones: CalendarMilestone[];
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col divide-y divide-border rounded-lg border border-border bg-card", className)}>
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
          <CalendarIcon className="size-4 text-primary" aria-hidden="true" />
          <span>Upcoming Dates</span>
        </span>
        <span className="font-mono text-xs text-muted-foreground">
          Asia/Kolkata (IST)
        </span>
      </div>
      {milestones.map((item) => {
        const cat = CATEGORY_STYLE[item.category];
        return (
          <div
            key={item.id}
            className="flex items-start justify-between gap-4 px-4 py-3.5"
          >
            <div className="flex min-w-0 items-start gap-3.5">
              <div className="flex w-12 shrink-0 flex-col items-center rounded-md border border-border bg-secondary/70 py-1.5 text-center">
                <span className="font-mono text-base leading-none font-semibold text-foreground tabular-nums">
                  {item.day}
                </span>
                <span className="mt-1 text-[11px] font-medium text-muted-foreground uppercase">
                  {item.month}
                </span>
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-sm font-medium text-foreground">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.authority}</p>
                {item.timeIst ? (
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {item.timeIst}
                  </span>
                ) : null}
              </div>
            </div>
            <Badge variant={cat.variant} className="shrink-0">
              {cat.label}
            </Badge>
          </div>
        );
      })}
    </div>
  );
}
