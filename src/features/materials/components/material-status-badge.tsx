"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  EyeOff,
  Hourglass,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  SCAN_VERDICT_LABELS,
  STATUS_LABELS,
} from "@/features/materials/i18n";
import type {
  MaterialScanVerdictDto,
  MaterialStatusDto,
} from "@/features/materials/types";

export function MaterialStatusBadge({
  status,
  locale,
}: {
  status: MaterialStatusDto;
  locale: "en" | "gu";
}) {
  const label = STATUS_LABELS[status][locale];
  switch (status) {
    case "APPROVED":
      return (
        <Badge variant="success">
          <CheckCircle2 className="size-3" aria-hidden="true" />
          <span>{label}</span>
        </Badge>
      );
    case "QUARANTINED":
    case "PENDING_REVIEW":
    case "RESERVED":
      return (
        <Badge variant="warning">
          <Hourglass className="size-3" aria-hidden="true" />
          <span>{label}</span>
        </Badge>
      );
    case "REJECTED":
      return (
        <Badge variant="danger">
          <XCircle className="size-3" aria-hidden="true" />
          <span>{label}</span>
        </Badge>
      );
    case "HIDDEN":
    case "EXPIRED":
      return (
        <Badge variant="neutral">
          {status === "HIDDEN" ? (
            <EyeOff className="size-3" aria-hidden="true" />
          ) : (
            <Clock className="size-3" aria-hidden="true" />
          )}
          <span>{label}</span>
        </Badge>
      );
    case "DELETE_PENDING":
    case "PURGED":
      return (
        <Badge variant="neutral">
          <Trash2 className="size-3" aria-hidden="true" />
          <span>{label}</span>
        </Badge>
      );
  }
}

export function MaterialScanBadge({
  verdict,
  locale,
}: {
  verdict: MaterialScanVerdictDto;
  locale: "en" | "gu";
}) {
  const label = SCAN_VERDICT_LABELS[verdict][locale];
  switch (verdict) {
    case "CLEAN":
      return (
        <Badge variant="teal">
          <ShieldCheck className="size-3" aria-hidden="true" />
          <span>{label}</span>
        </Badge>
      );
    case "NOT_SCANNED":
      return (
        <Badge variant="info">
          <Clock className="size-3" aria-hidden="true" />
          <span>{label}</span>
        </Badge>
      );
    case "SCAN_FAILED":
      return (
        <Badge variant="warning">
          <AlertTriangle className="size-3" aria-hidden="true" />
          <span>{label}</span>
        </Badge>
      );
    case "INFECTED":
      return (
        <Badge variant="danger">
          <ShieldAlert className="size-3" aria-hidden="true" />
          <span>{label}</span>
        </Badge>
      );
  }
}
