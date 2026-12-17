import * as React from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  FileSearch,
  HelpCircle,
  Info,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { cn } from "@/lib/utils";

export type EligibilityState = "eligible" | "not_eligible" | "needs_verification";

const ELIGIBILITY_MAP: Record<
  EligibilityState,
  { label: string; variant: "success" | "danger" | "warning"; icon: React.ReactNode }
> = {
  eligible: {
    label: "Eligible",
    variant: "success",
    icon: <CheckCircle2 aria-hidden="true" />,
  },
  not_eligible: {
    label: "Not eligible",
    variant: "danger",
    icon: <XCircle aria-hidden="true" />,
  },
  needs_verification: {
    label: "Needs verification",
    variant: "warning",
    icon: <HelpCircle aria-hidden="true" />,
  },
};

export function EligibilityBadge({ state }: { state: EligibilityState }) {
  const cfg = ELIGIBILITY_MAP[state];
  return (
    <Badge variant={cfg.variant}>
      {cfg.icon}
      <span>{cfg.label}</span>
    </Badge>
  );
}

export type RecruitmentStatus =
  | "upcoming"
  | "open"
  | "closing_soon"
  | "closed"
  | "postponed"
  | "cancelled";

const STATUS_MAP: Record<
  RecruitmentStatus,
  {
    label: string;
    variant: "info" | "success" | "warning" | "neutral" | "danger";
    icon: React.ReactNode;
  }
> = {
  upcoming: {
    label: "Upcoming",
    variant: "info",
    icon: <Calendar aria-hidden="true" />,
  },
  open: {
    label: "Open",
    variant: "success",
    icon: <CheckCircle2 aria-hidden="true" />,
  },
  closing_soon: {
    label: "Closing soon",
    variant: "warning",
    icon: <Clock aria-hidden="true" />,
  },
  closed: {
    label: "Closed",
    variant: "neutral",
    icon: <XCircle aria-hidden="true" />,
  },
  postponed: {
    label: "Postponed",
    variant: "warning",
    icon: <AlertTriangle aria-hidden="true" />,
  },
  cancelled: {
    label: "Cancelled",
    variant: "danger",
    icon: <XCircle aria-hidden="true" />,
  },
};

export function RecruitmentStatusBadge({ status }: { status: RecruitmentStatus }) {
  const cfg = STATUS_MAP[status];
  return (
    <Badge variant={cfg.variant}>
      {cfg.icon}
      <span>{cfg.label}</span>
    </Badge>
  );
}

export type DataTrustState = "verified" | "extracted" | "not_announced" | "stale";

const TRUST_MAP: Record<
  DataTrustState,
  {
    label: string;
    variant: "success" | "warning" | "neutral" | "danger";
    icon: React.ReactNode;
  }
> = {
  verified: {
    label: "Verified official",
    variant: "success",
    icon: <CheckCircle2 aria-hidden="true" />,
  },
  extracted: {
    label: "Extracted (needs review)",
    variant: "warning",
    icon: <FileSearch aria-hidden="true" />,
  },
  not_announced: {
    label: "Not announced",
    variant: "neutral",
    icon: <Info aria-hidden="true" />,
  },
  stale: {
    label: "Stale / Sync error",
    variant: "danger",
    icon: <AlertTriangle aria-hidden="true" />,
  },
};

export function DataTrustBadge({ state }: { state: DataTrustState }) {
  const cfg = TRUST_MAP[state];
  return (
    <Badge variant={cfg.variant}>
      {cfg.icon}
      <span>{cfg.label}</span>
    </Badge>
  );
}

export type DeadlineKind = "application" | "fee" | "exam" | "admit_card";

export interface DeadlineIndicatorProps {
  kind: DeadlineKind;
  dateLabel: string;
  urgent?: boolean;
  className?: string;
}

const KIND_LABELS: Record<DeadlineKind, string> = {
  application: "Application deadline",
  fee: "Fee deadline",
  exam: "Exam date",
  admit_card: "Admit card",
};

export function DeadlineIndicator({
  kind,
  dateLabel,
  urgent = false,
  className,
}: DeadlineIndicatorProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs",
        urgent
          ? "border-warning-foreground/25 bg-warning text-warning-foreground"
          : "border-border bg-secondary/50 text-foreground",
        className
      )}
    >
      <span className="inline-flex items-center gap-1.5 font-medium">
        <Clock className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{KIND_LABELS[kind]}</span>
      </span>
      <span className="font-mono font-medium tabular-nums">{dateLabel}</span>
    </div>
  );
}
