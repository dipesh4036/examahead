import * as React from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/reui/badge";

export interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  detail: string;
  kind: "original" | "revised" | "upcoming" | "completed";
}

const KIND_BADGE: Record<
  TimelineEvent["kind"],
  { label: string; variant: "neutral" | "warning" | "info" | "success" }
> = {
  completed: { label: "Published", variant: "success" },
  original: { label: "Original", variant: "neutral" },
  revised: { label: "Revised", variant: "warning" },
  upcoming: { label: "Scheduled", variant: "info" },
};

export function RecruitmentTimeline({
  events,
  className,
}: {
  events: TimelineEvent[];
  className?: string;
}) {
  return (
    <ol className={cn("relative flex flex-col gap-5 border-l border-border pl-5", className)}>
      {events.map((event) => {
        const badge = KIND_BADGE[event.kind];
        return (
          <li key={event.id} className="relative flex flex-col gap-1">
            <span
              aria-hidden="true"
              className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card bg-primary"
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                {event.date}
              </span>
              <Badge variant={badge.variant}>{badge.label}</Badge>
            </div>
            <p className="text-sm font-semibold text-foreground">{event.title}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {event.detail}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
