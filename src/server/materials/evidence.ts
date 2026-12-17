import { prisma } from "@/lib/db";
import { computeMaterialRetention } from "@/server/materials/expiry";
import { MaterialServiceError } from "@/server/materials/service";

export type EvidenceState =
  | "CONFIRMED"
  | "TENTATIVE"
  | "POSTPONED"
  | "CANCELLED"
  | "SUPERSEDED";

export async function recordExamCompletionEvidence(params: {
  examId: string;
  stageId: string | null;
  authority: string | null;
  evidenceType: string;
  state: EvidenceState;
  completedAt: Date | null;
  completedDateIso: string | null;
  isDateOnly: boolean;
  sourceUrl: string;
  reviewerId: string;
  applyToAllStages?: boolean;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(params.sourceUrl);
  } catch {
    throw new MaterialServiceError(400, "INVALID_SOURCE_URL", "Invalid source URL");
  }
  if (parsedUrl.protocol !== "https:") {
    throw new MaterialServiceError(
      400,
      "INVALID_SOURCE_URL",
      "Evidence sourceUrl must use HTTPS"
    );
  }

  return prisma.$transaction(async (tx) => {
    const exam = await tx.exam.findUnique({
      where: { id: params.examId },
      select: { id: true },
    });
    if (!exam) {
      throw new MaterialServiceError(404, "EXAM_NOT_FOUND", "Exam not found");
    }
    if (params.stageId) {
      const stage = await tx.examStage.findFirst({
        where: { id: params.stageId, examId: params.examId },
        select: { id: true },
      });
      if (!stage) {
        throw new MaterialServiceError(
          400,
          "STAGE_EXAM_MISMATCH",
          "Stage does not belong to exam"
        );
      }
    }

    const latest = await tx.examCompletionEvidence.findFirst({
      where: { examId: params.examId, stageId: params.stageId },
      orderBy: { revision: "desc" },
      select: { revision: true },
    });
    const nextRevision = (latest?.revision ?? 0) + 1;

    const evidence = await tx.examCompletionEvidence.create({
      data: {
        examId: params.examId,
        stageId: params.stageId,
        authority: params.authority,
        evidenceType: params.evidenceType,
        state: params.state,
        completedAt: params.completedAt,
        completedDateIso: params.completedDateIso,
        isDateOnly: params.isDateOnly,
        sourceUrl: params.sourceUrl,
        reviewerId: params.reviewerId,
        revision: nextRevision,
        observedAt: now,
      },
    });

    const scopeWhere =
      params.stageId !== null
        ? { stageId: params.stageId }
        : params.applyToAllStages
          ? {}
          : { stageId: null };

    const affected = await tx.communityMaterial.findMany({
      where: {
        examId: params.examId,
        ...scopeWhere,
        status: {
          notIn: ["PURGED", "DELETE_PENDING", "EXPIRED"],
        },
      },
      select: {
        id: true,
        uploaderId: true,
        storageKey: true,
        sealedVersionId: true,
        actualBytes: true,
        declaredBytes: true,
        createdAt: true,
        status: true,
        version: true,
      },
    });

    let expiredCount = 0;
    const isCancelledOrPostponed =
      params.state === "CANCELLED" ||
      params.state === "POSTPONED" ||
      params.state === "TENTATIVE";

    for (const mat of affected) {
      const retention = computeMaterialRetention({
        uploadedAt: mat.createdAt,
        completedAt:
          params.state === "CONFIRMED" ? params.completedAt : null,
        completedDateIso:
          params.state === "CONFIRMED" ? params.completedDateIso : null,
        isDateOnly: params.isDateOnly,
        cancelledOrPostponed: isCancelledOrPostponed,
      });

      const isNowExpired =
        retention.retentionDeadlineAt.getTime() <= now.getTime() ||
        (retention.accessExpiresAt !== null &&
          retention.accessExpiresAt.getTime() <= now.getTime());

      await tx.communityMaterial.updateMany({
        where: { id: mat.id, version: mat.version },
        data: {
          accessExpiresAt: retention.accessExpiresAt,
          retentionDeadlineAt: retention.retentionDeadlineAt,
          retentionState: isNowExpired ? "EXPIRED" : retention.retentionState,
          evidenceRevision: nextRevision,
          ...(isNowExpired
            ? {
                status: "EXPIRED",
                cleanupStatus: "queued_expired",
                cleanupNextRetryAt: now,
              }
            : {}),
          version: { increment: 1 },
        },
      });

      if (isNowExpired) {
        expiredCount++;
        await tx.materialCleanupJob.create({
          data: {
            materialId: mat.id,
            storageKey: mat.storageKey,
            versionId: mat.sealedVersionId,
            purpose: "EXPIRED",
            bytes: BigInt(mat.actualBytes ?? mat.declaredBytes),
            ownerLedgerId: mat.uploaderId ? `user:${mat.uploaderId}` : null,
            status: "PENDING",
            nextRetryAt: now,
          },
        });
      }
    }

    return {
      evidenceId: evidence.id,
      revision: nextRevision,
      affectedMaterials: affected.length,
      expiredCount,
    };
  });
}

export async function listRecentCompletionEvidence(limit = 20) {
  const rows = await prisma.examCompletionEvidence.findMany({
    orderBy: [{ observedAt: "desc" }, { revision: "desc" }],
    take: Math.min(50, Math.max(1, limit)),
    select: {
      id: true,
      examId: true,
      stageId: true,
      authority: true,
      evidenceType: true,
      state: true,
      completedDateIso: true,
      sourceUrl: true,
      revision: true,
      observedAt: true,
      exam: { select: { title: true } },
      stage: { select: { name: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    examId: r.examId,
    examTitle: r.exam.title,
    stageName: r.stage?.name ?? null,
    authority: r.authority,
    evidenceType: r.evidenceType,
    state: r.state,
    completedDateIso: r.completedDateIso,
    sourceUrl: r.sourceUrl,
    revision: r.revision,
    observedAtIso: r.observedAt.toISOString(),
  }));
}
