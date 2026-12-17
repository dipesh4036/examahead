import type {
  MaterialRetentionState,
  MaterialScanVerdict,
  MaterialStatus,
} from "@prisma/client";
import { MATERIALS_POLICY } from "@/server/materials/policy";

export interface RetentionInput {
  uploadedAt: Date;
  completedAt?: Date | null;
  completedDateIso?: string | null;
  isDateOnly?: boolean;
  cancelledOrPostponed?: boolean;
  graceDays?: number;
}

export interface RetentionResult {
  accessExpiresAt: Date | null;
  retentionDeadlineAt: Date;
  retentionState: MaterialRetentionState;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function istEndOfDayUtc(dateIso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  // Verify exact calendar day without JS Date rollover (e.g. 2026-02-30)
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  // End of IST day (23:59:59.999+05:30)
  const dt = new Date(`${dateIso}T23:59:59.999+05:30`);
  return Number.isFinite(dt.getTime()) ? dt : null;
}

export function computeMaterialRetention(
  input: RetentionInput
): RetentionResult {
  if (!Number.isFinite(input.uploadedAt.getTime())) {
    throw new Error("Invalid uploadedAt timestamp");
  }
  const graceDays = input.graceDays ?? MATERIALS_POLICY.defaultGraceDays;
  if (!Number.isFinite(graceDays) || graceDays < 0 || graceDays > 365) {
    throw new Error("Invalid graceDays");
  }

  const maxCeiling = new Date(
    input.uploadedAt.getTime() + MATERIALS_POLICY.unknownRetentionMaxDays * DAY_MS
  );

  if (input.cancelledOrPostponed) {
    return {
      accessExpiresAt: null,
      retentionDeadlineAt: maxCeiling,
      retentionState: "REVIEW_REQUIRED",
    };
  }

  let anchor: Date | null = null;
  if (input.completedAt) {
    if (Number.isFinite(input.completedAt.getTime())) {
      anchor = input.completedAt;
    }
  } else if (input.completedDateIso) {
    anchor = istEndOfDayUtc(input.completedDateIso);
  }

  if (!anchor) {
    return {
      accessExpiresAt: null,
      retentionDeadlineAt: maxCeiling,
      retentionState: "REVIEW_REQUIRED",
    };
  }

  const accessExpiresAt = new Date(anchor.getTime() + graceDays * DAY_MS);
  return {
    accessExpiresAt,
    retentionDeadlineAt: accessExpiresAt,
    retentionState: "ACTIVE",
  };
}

export function isMaterialAvailable(
  mat: {
    status: MaterialStatus;
    scanVerdict: MaterialScanVerdict;
    accessExpiresAt: Date | null;
    retentionDeadlineAt: Date;
  },
  now = new Date()
): boolean {
  if (mat.status !== "APPROVED" || mat.scanVerdict !== "CLEAN") {
    return false;
  }
  if (mat.retentionDeadlineAt.getTime() <= now.getTime()) {
    return false;
  }
  if (mat.accessExpiresAt && mat.accessExpiresAt.getTime() <= now.getTime()) {
    return false;
  }
  return true;
}
