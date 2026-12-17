import type { MaterialScanVerdict, MaterialStatus } from "@prisma/client";

const ALLOWED_TRANSITIONS: Record<MaterialStatus, MaterialStatus[]> = {
  RESERVED: ["QUARANTINED", "DELETE_PENDING"],
  QUARANTINED: ["PENDING_REVIEW", "REJECTED", "HIDDEN", "DELETE_PENDING"],
  PENDING_REVIEW: ["APPROVED", "REJECTED", "HIDDEN", "DELETE_PENDING"],
  APPROVED: ["HIDDEN", "EXPIRED", "DELETE_PENDING"],
  REJECTED: ["DELETE_PENDING"],
  HIDDEN: ["APPROVED", "EXPIRED", "DELETE_PENDING"],
  EXPIRED: ["DELETE_PENDING"],
  DELETE_PENDING: ["PURGED"],
  PURGED: [],
};

export function canApproveMaterial(
  fromStatus: MaterialStatus,
  scanVerdict: MaterialScanVerdict
): boolean {
  if (fromStatus !== "PENDING_REVIEW" && fromStatus !== "HIDDEN") {
    return false;
  }
  return scanVerdict === "CLEAN";
}

export function assertMaterialTransition(
  fromStatus: MaterialStatus,
  toStatus: MaterialStatus,
  scanVerdict: MaterialScanVerdict
): void {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] ?? [];
  if (!allowed.includes(toStatus)) {
    throw new Error(`Invalid material transition: ${fromStatus} -> ${toStatus}`);
  }
  if (toStatus === "APPROVED" && !canApproveMaterial(fromStatus, scanVerdict)) {
    throw new Error(
      `Cannot approve material with scanVerdict=${scanVerdict} from ${fromStatus}`
    );
  }
}
