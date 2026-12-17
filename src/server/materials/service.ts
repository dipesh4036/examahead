import crypto from "node:crypto";
import type {
  MaterialCategoryDto,
  MaterialLanguageDto,
} from "@/features/materials/types";
import { prisma } from "@/lib/db";
import { isMaterialAvailable } from "@/server/materials/expiry";
import { validatePdfBuffer } from "@/server/materials/pdf-validator";
import { MATERIALS_POLICY } from "@/server/materials/policy";
import { assertMaterialTransition } from "@/server/materials/state-machine";
import {
  CloudflareR2Storage,
  getR2ConfigFromEnv,
} from "@/server/materials/storage/r2";
import type { MaterialStorageAdapter } from "@/server/materials/storage/types";
import { reserveUploadInDb } from "@/server/repositories/materials-repository";

function computeUploadFingerprint(params: {
  examId: string;
  stageId: string | null;
  title: string;
  description: string | null;
  category: MaterialCategoryDto;
  language: MaterialLanguageDto;
  declaredBytes: number;
}): string {
  return crypto
    .createHash("sha256")
    .update(
      JSON.stringify({
        examId: params.examId,
        stageId: params.stageId,
        title: params.title,
        description: params.description,
        category: params.category,
        language: params.language,
        declaredBytes: params.declaredBytes,
      })
    )
    .digest("hex");
}

export function resolveProductionStorage(): MaterialStorageAdapter | null {
  const cfg = getR2ConfigFromEnv();
  if (!cfg) return null;
  return new CloudflareR2Storage(cfg);
}

export class MaterialServiceError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
  }
}

export async function initiateMaterialUpload(params: {
  ownerId: string;
  examId: string;
  stageId: string | null;
  title: string;
  description: string | null;
  category: MaterialCategoryDto;
  language: MaterialLanguageDto;
  declaredBytes: number;
  idempotencyKey: string;
  storage: MaterialStorageAdapter;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const stagingKey = `quarantine/${crypto.randomUUID()}.pdf`;
  const reservedSealedKey = `sealed/${crypto.randomUUID()}.pdf`;
  const requestFingerprint = computeUploadFingerprint(params);
  const reserved = await reserveUploadInDb({
    ...params,
    stagingKey,
    reservedSealedKey,
    requestFingerprint,
    now,
  });

  if ("existing" in reserved && reserved.existing) {
    const ex = reserved.existing;
    if (ex.requestFingerprint && ex.requestFingerprint !== requestFingerprint) {
      throw new MaterialServiceError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "Idempotency key already used with a different upload payload"
      );
    }
    const windowEndMs = Math.min(
      ex.expiresAt.getTime(),
      ex.signedPutExpiresAt.getTime()
    );
    if (ex.state !== "PENDING" || windowEndMs <= now.getTime()) {
      throw new MaterialServiceError(
        409,
        "RESERVATION_NOT_ACTIVE",
        "Upload reservation already finalized or expired"
      );
    }
    const remainingSec = Math.floor((windowEndMs - now.getTime()) / 1000);
    if (remainingSec < 1) {
      throw new MaterialServiceError(
        409,
        "RESERVATION_EXPIRED",
        "Upload reservation window expired"
      );
    }
    const ttlSeconds = Math.min(MATERIALS_POLICY.signedPutTtlSeconds, remainingSec);
    const put = await params.storage.createSignedPut({
      key: ex.stagingKey,
      contentType: "application/pdf",
      contentLength: ex.declaredBytes,
      ttlSeconds,
    });
    return {
      reservationId: ex.id,
      materialId: ex.material.publicId,
      upload: {
        ...put,
        expiresAtIso: new Date(now.getTime() + ttlSeconds * 1000).toISOString(),
      },
    };
  }

  const put = await params.storage.createSignedPut({
    key: stagingKey,
    contentType: "application/pdf",
    contentLength: params.declaredBytes,
    ttlSeconds: MATERIALS_POLICY.signedPutTtlSeconds,
  });

  return {
    reservationId: reserved.reservation.id,
    materialId: reserved.materialPublicId,
    upload: put,
  };
}

export async function completeMaterialUpload(params: {
  reservationId: string;
  ownerId: string;
  storage: MaterialStorageAdapter;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const reservation = await prisma.materialUploadReservation.findUnique({
    where: { id: params.reservationId },
    include: { material: true },
  });

  if (!reservation || reservation.ownerId !== params.ownerId) {
    throw new MaterialServiceError(404, "NOT_FOUND", "Reservation not found");
  }

  if (reservation.state === "FINALIZED") {
    return {
      materialId: reservation.material.publicId,
      status: reservation.material.status,
      scanVerdict: reservation.material.scanVerdict,
    };
  }

  if (
    reservation.state !== "PENDING" ||
    reservation.expiresAt.getTime() <= now.getTime()
  ) {
    throw new MaterialServiceError(
      409,
      "RESERVATION_EXPIRED",
      "Upload reservation expired"
    );
  }

  const head = await params.storage.headObject(reservation.stagingKey);
  if (!head) {
    throw new MaterialServiceError(
      400,
      "UPLOAD_OBJECT_MISSING",
      "Uploaded PDF object not found in quarantine"
    );
  }

  if (head.contentLength !== reservation.declaredBytes) {
    await params.storage.deleteObject(reservation.stagingKey).catch(() => {});
    throw new MaterialServiceError(
      413,
      "BYTE_LENGTH_MISMATCH",
      "Uploaded file size does not match declared bytes"
    );
  }

  const bytes = await params.storage.readBoundedBytes(
    reservation.stagingKey,
    MATERIALS_POLICY.maxFileBytes
  );
  const validation = validatePdfBuffer(bytes, reservation.declaredBytes);
  if (!validation.valid || !validation.sha256) {
    await params.storage.deleteObject(reservation.stagingKey).catch(() => {});
    throw new MaterialServiceError(
      400,
      validation.reason ?? "INVALID_PDF",
      "Uploaded file failed PDF validation"
    );
  }

  const sealedKey =
    reservation.reservedSealedKey ?? `sealed/${reservation.material.publicId}.pdf`;
  if (!reservation.reservedSealedKey) {
    await prisma.materialUploadReservation.update({
      where: { id: reservation.id },
      data: { reservedSealedKey: sealedKey },
    });
  }
  await prisma.communityMaterial.updateMany({
    where: {
      id: reservation.materialId,
      version: reservation.material.version,
      status: "RESERVED",
    },
    data: {
      cleanupStatus: "sealing_in_progress",
      cleanupNextRetryAt: new Date(now.getTime() + 60_000),
    },
  });

  try {
    await params.storage.copyImmutable(
      reservation.stagingKey,
      sealedKey,
      head.etag
    );

    await prisma.$transaction(async (tx) => {
      assertMaterialTransition(
        reservation.material.status,
        "QUARANTINED",
        "NOT_SCANNED"
      );

      const updatedMat = await tx.communityMaterial.updateMany({
        where: {
          id: reservation.materialId,
          version: reservation.material.version,
          status: "RESERVED",
        },
        data: {
          storageKey: sealedKey,
          actualBytes: bytes.byteLength,
          sha256: validation.sha256,
          status: "QUARANTINED",
          scanVerdict: "NOT_SCANNED",
          cleanupStatus: "staging_cleanup_pending",
          cleanupNextRetryAt:
            reservation.stagingCleanupAfterAt ?? new Date(now.getTime() + 60_000),
          version: { increment: 1 },
        },
      });
      if (updatedMat.count !== 1) {
        throw new MaterialServiceError(
          409,
          "CONCURRENT_MODIFICATION",
          "Material state changed concurrently"
        );
      }

      await tx.materialUploadReservation.update({
        where: { id: reservation.id },
        data: {
          state: "FINALIZED",
          actualBytes: bytes.byteLength,
        },
      });

      await tx.materialQuotaLedger.update({
        where: { id: `user:${params.ownerId}` },
        data: {
          pendingBytes: { decrement: reservation.declaredBytes },
          activeBytes: { increment: bytes.byteLength },
        },
      });
      await tx.materialQuotaLedger.update({
        where: { id: "global" },
        data: {
          pendingBytes: { decrement: reservation.declaredBytes },
          activeBytes: { increment: bytes.byteLength },
        },
      });
    });
  } catch (err) {
    await prisma.communityMaterial
      .update({
        where: { id: reservation.materialId },
        data: {
          cleanupStatus: "orphan_cleanup_pending",
          cleanupNextRetryAt: now,
        },
      })
      .catch(() => {});
    throw err;
  }

  await params.storage.deleteObject(reservation.stagingKey).catch(() => {});
  const stagingAbsent = await params.storage
    .verifyAbsent(reservation.stagingKey)
    .catch(() => false);
  if (stagingAbsent) {
    await prisma.communityMaterial
      .update({
        where: { id: reservation.materialId },
        data: { cleanupStatus: null, cleanupNextRetryAt: null },
      })
      .catch(() => {});
  }

  return {
    materialId: reservation.material.publicId,
    status: "QUARANTINED" as const,
    scanVerdict: "NOT_SCANNED" as const,
  };
}

export async function getSignedDownloadForMaterial(params: {
  publicId: string;
  storage: MaterialStorageAdapter;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const mat = await prisma.communityMaterial.findUnique({
    where: { publicId: params.publicId },
    select: {
      publicId: true,
      storageKey: true,
      status: true,
      scanVerdict: true,
      accessExpiresAt: true,
      retentionDeadlineAt: true,
    },
  });

  if (!mat || !isMaterialAvailable(mat, now)) {
    throw new MaterialServiceError(404, "NOT_FOUND", "Material not found");
  }

  const effectiveExpiryMs = mat.accessExpiresAt
    ? Math.min(mat.accessExpiresAt.getTime(), mat.retentionDeadlineAt.getTime())
    : mat.retentionDeadlineAt.getTime();
  const remainingSec = Math.floor((effectiveExpiryMs - now.getTime()) / 1000);
  if (remainingSec < 1) {
    throw new MaterialServiceError(404, "EXPIRED", "Material expired");
  }
  const ttlSeconds = Math.min(MATERIALS_POLICY.signedGetTtlSeconds, remainingSec);

  return params.storage.createSignedGet({
    key: mat.storageKey,
    downloadFilename: `examahead-${mat.publicId}.pdf`,
    ttlSeconds,
  });
}

export async function requestOwnMaterialDeletion(params: {
  publicId: string;
  ownerId: string;
}) {
  const mat = await prisma.communityMaterial.findUnique({
    where: { publicId: params.publicId },
  });
  if (!mat || mat.uploaderId !== params.ownerId || mat.status === "PURGED") {
    throw new MaterialServiceError(404, "NOT_FOUND", "Material not found");
  }
  if (mat.status === "DELETE_PENDING") {
    return { id: mat.publicId, status: mat.status };
  }

  assertMaterialTransition(mat.status, "DELETE_PENDING", mat.scanVerdict);
  const updated = await prisma.communityMaterial.updateMany({
    where: {
      id: mat.id,
      uploaderId: params.ownerId,
      version: mat.version,
      status: { notIn: ["DELETE_PENDING", "PURGED"] },
    },
    data: {
      status: "DELETE_PENDING",
      cleanupStatus: "queued_owner_delete",
      cleanupNextRetryAt: new Date(),
      version: { increment: 1 },
    },
  });
  if (updated.count !== 1) {
    throw new MaterialServiceError(
      409,
      "CONCURRENT_MODIFICATION",
      "Material state changed concurrently"
    );
  }
  return { id: mat.publicId, status: "DELETE_PENDING" as const };
}

export async function moderateMaterial(params: {
  publicId: string;
  actorId: string;
  action: "APPROVE" | "REJECT" | "HIDE";
  reasonCode: string | null;
  storage?: MaterialStorageAdapter | null;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const mat = await prisma.communityMaterial.findUnique({
    where: { publicId: params.publicId },
  });
  if (!mat) {
    throw new MaterialServiceError(404, "NOT_FOUND", "Material not found");
  }

  if (
    (params.action === "REJECT" || params.action === "HIDE") &&
    (!params.reasonCode || !params.reasonCode.trim())
  ) {
    throw new MaterialServiceError(
      400,
      "REASON_REQUIRED",
      "Moderation reason code is required for reject or hide"
    );
  }

  const targetStatus =
    params.action === "APPROVE"
      ? "APPROVED"
      : params.action === "REJECT"
        ? "REJECTED"
        : "HIDDEN";

  try {
    assertMaterialTransition(mat.status, targetStatus, mat.scanVerdict);
  } catch (err) {
    throw new MaterialServiceError(
      409,
      "INVALID_MODERATION_TRANSITION",
      err instanceof Error ? err.message : "Invalid transition"
    );
  }

  if (params.action === "APPROVE") {
    if (
      mat.retentionDeadlineAt.getTime() <= now.getTime() ||
      (mat.accessExpiresAt && mat.accessExpiresAt.getTime() <= now.getTime())
    ) {
      throw new MaterialServiceError(
        409,
        "MATERIAL_EXPIRED",
        "Cannot approve material past retention or exam completion deadline"
      );
    }
    if (mat.scanVerdict !== "CLEAN" || !mat.sha256) {
      throw new MaterialServiceError(
        409,
        "SCAN_NOT_CLEAN",
        "Material requires a trusted CLEAN scan verdict linked to sealed bytes"
      );
    }
    if (params.storage) {
      const head = await params.storage.headObject(mat.storageKey);
      const expectedBytes = mat.actualBytes ?? mat.declaredBytes;
      if (!head || head.contentLength !== expectedBytes) {
        throw new MaterialServiceError(
          409,
          "SEALED_OBJECT_MISSING",
          "Sealed PDF object is missing or size-mismatched in storage"
        );
      }
    }
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.communityMaterial.updateMany({
      where: { id: mat.id, version: mat.version },
      data: {
        status: targetStatus,
        moderationReasonCode: params.reasonCode,
        moderatedAt: new Date(),
        version: { increment: 1 },
      },
    });
    if (updated.count !== 1) {
      throw new MaterialServiceError(409, "CONFLICT", "Concurrent moderation");
    }

    await tx.materialModerationEvent.create({
      data: {
        materialId: mat.id,
        actorId: params.actorId,
        fromStatus: mat.status,
        toStatus: targetStatus,
        reasonCode: params.reasonCode,
      },
    });
  });

  return { id: mat.publicId, status: targetStatus };
}
