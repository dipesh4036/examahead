import type { MaterialRetentionState } from "@prisma/client";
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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return null;
  // End of IST day (23:59:59.999+05:30) == 18:29:59.999Z
  const dt = new Date(`${dateIso}T23:59:59.999+05:30`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function computeMaterialRetention(
  input: RetentionInput
): RetentionResult {
  const graceDays = input.graceDays ?? MATERIALS_POLICY.defaultGraceDays;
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
    anchor = input.completedAt;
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
