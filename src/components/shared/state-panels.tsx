import * as React from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  className,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-2.5 rounded-lg border border-dashed border-border bg-card p-5",
        className
      )}
    >
      <div className="inline-flex size-9 items-center justify-center rounded-md bg-secondary text-foreground">
        <Inbox className="size-4" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {actionLabel ? (
        <Button type="button" size="sm" variant="outline" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function LoadingState({ className }: { className?: string }) {
  return (
    <div
      aria-label="Loading content"
      className={cn(
        "flex flex-col gap-3 rounded-lg border border-border bg-card p-5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="size-9 rounded-md" />
      </div>
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <div className="grid grid-cols-2 gap-3 pt-2">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  );
}

export function ErrorState({
  title,
  description,
  lastKnownTimestamp,
  onRetry,
  className,
}: {
  title: string;
  description: string;
  lastKnownTimestamp?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <Alert
      variant="destructive"
      className={cn(
        "flex flex-col items-start gap-2.5 bg-danger p-5 text-danger-foreground",
        className
      )}
    >
      <AlertTitle className="flex items-center gap-2 text-sm font-semibold">
        <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
        <span>{title}</span>
      </AlertTitle>
      <AlertDescription className="text-xs leading-relaxed text-danger-foreground">
        {description}
      </AlertDescription>
      {lastKnownTimestamp ? (
        <p className="font-mono text-xs opacity-90 tabular-nums">
          Last-known sync: {lastKnownTimestamp}
        </p>
      ) : null}
      {onRetry ? (
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          <span>Retry sync</span>
        </Button>
      ) : null}
    </Alert>
  );
}
