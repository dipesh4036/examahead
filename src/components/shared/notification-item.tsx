import * as React from "react";
import { AlertTriangle, Bell, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface NotificationItemProps {
  typeLabel: string;
  title: string;
  authority: string;
  adNumber: string;
  publishedDate: string;
  officialHref?: string;
  needsReview?: boolean;
  className?: string;
}

export function NotificationItem({
  typeLabel,
  title,
  authority,
  adNumber,
  publishedDate,
  officialHref = "#official-notice",
  needsReview = false,
  className,
}: NotificationItemProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-secondary/30",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="info">
            <Bell aria-hidden="true" />
            <span>{typeLabel}</span>
          </Badge>
          {needsReview ? (
            <Badge variant="warning">
              <AlertTriangle aria-hidden="true" />
              <span>Match needs review</span>
            </Badge>
          ) : null}
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {publishedDate}
        </span>
      </div>

      <p className="text-sm font-semibold text-foreground">{title}</p>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{authority}</span>
          <span className="font-mono tabular-nums">{adNumber}</span>
        </span>
        <a
          href={officialHref}
          onClick={(e) => {
            if (officialHref.startsWith("#")) e.preventDefault();
          }}
          className="inline-flex items-center gap-1 font-medium text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          <span>Official notice</span>
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
