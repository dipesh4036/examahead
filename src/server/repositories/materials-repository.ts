import { Prisma } from "@prisma/client";
import type {
  MaterialCategoryDto,
  MaterialLanguageDto,
  OwnerMaterialDto,
  PublicMaterialDto,
} from "@/features/materials/types";
import { getTodayIstIso } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { computeMaterialRetention } from "@/server/materials/expiry";
import { MATERIALS_POLICY } from "@/server/materials/policy";

export async function listApprovedMaterials(options: {
  examId?: string;
  stageId?: string;
  category?: MaterialCategoryDto;
  language?: MaterialLanguageDto;
  cursor?: string;
  limit?: number;
  now?: Date;
}): Promise<{ items: PublicMaterialDto[]; nextCursor: string | null }> {
  const now = options.now ?? new Date();
  const limit = Math.min(
    MATERIALS_POLICY.maxListLimit,
    Math.max(1, options.limit ?? MATERIALS_POLICY.defaultListLimit)
  );

  const rows = await prisma.communityMaterial.findMany({
    where: {
      status: "APPROVED",
      scanVerdict: "CLEAN",
      ...(options.examId ? { examId: options.examId } : {}),
      ...(options.stageId ? { stageId: options.stageId } : {}),
      ...(options.category ? { category: options.category } : {}),
      ...(options.language ? { language: options.language } : {}),
      OR: [{ accessExpiresAt: null }, { accessExpiresAt: { gt: now } }],
      retentionDeadlineAt: { gt: now },
    },
    select: {
      publicId: true,
      examId: true,
      stageId: true,
      title: true,
      description: true,
      category: true,
      language: true,
      actualBytes: true,
      declaredBytes: true,
      createdAt: true,
      accessExpiresAt: true,
      exam: { select: { title: true } },
      stage: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    ...(options.cursor ? { cursor: { publicId: options.cursor }, skip: 1 } : {}),
    take: limit + 1,
  });

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;

  return {
    items: pageRows.map((r) => ({
      id: r.publicId,
      examId: r.examId,
      examTitle: r.exam.title,
      stageId: r.stageId,
      stageName: r.stage?.name ?? null,
      title: r.title,
      description: r.description,
      category: r.category,
      language: r.language,
      byteSize: r.actualBytes ?? r.declaredBytes,
      authorLabel: "Anonymous",
      sharedAtIso: r.createdAt.toISOString(),
      accessExpiresAtIso: r.accessExpiresAt?.toISOString() ?? null,
    })),
    nextCursor: hasMore ? pageRows[pageRows.length - 1].publicId : null,
  };
}

export async function listOwnerMaterials(
  userId: string
): Promise<OwnerMaterialDto[]> {
  if (!userId) return [];
  const rows = await prisma.communityMaterial.findMany({
    where: {
      uploaderId: userId,
      status: { not: "PURGED" },
    },
    select: {
      publicId: true,
      examId: true,
      stageId: true,
      title: true,
      category: true,
      language: true,
      actualBytes: true,
      declaredBytes: true,
      status: true,
      scanVerdict: true,
      moderationReasonCode: true,
      createdAt: true,
      accessExpiresAt: true,
      exam: { select: { title: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: 50,
  });

  return rows.map((r) => ({
    id: r.publicId,
    examId: r.examId,
    examTitle: r.exam.title,
    stageId: r.stageId,
    title: r.title,
    category: r.category,
    language: r.language,
    byteSize: r.actualBytes ?? r.declaredBytes,
    status: r.status,
    scanVerdict: r.scanVerdict,
    moderationReasonCode: r.moderationReasonCode,
    createdAtIso: r.createdAt.toISOString(),
    accessExpiresAtIso: r.accessExpiresAt?.toISOString() ?? null,
  }));
}

export async function listAdminMaterials(options?: {
  status?: string;
  limit?: number;
}) {
  const limit = Math.min(50, Math.max(1, options?.limit ?? 20));
  return prisma.communityMaterial.findMany({
    where: {
      ...(options?.status ? { status: options.status as never } : {}),
    },
    select: {
      publicId: true,
      examId: true,
      stageId: true,
      title: true,
      category: true,
      language: true,
      actualBytes: true,
      declaredBytes: true,
      status: true,
      scanVerdict: true,
      retentionState: true,
      moderationReasonCode: true,
      accessExpiresAt: true,
      retentionDeadlineAt: true,
      createdAt: true,
      exam: { select: { title: true } },
      _count: { select: { reports: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: limit,
  });
}

export class QuotaExceededError extends Error {
  constructor(
    public readonly code:
      | "DAILY_LIMIT_REACHED"
      | "USER_STORAGE_QUOTA_EXCEEDED"
      | "GLOBAL_STORAGE_QUOTA_EXCEEDED"
  ) {
    super(code);
  }
}

export class ExamValidationError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export async function reserveUploadInDb(params: {
  ownerId: string;
  examId: string;
  stageId: string | null;
  title: string;
  description: string | null;
  category: MaterialCategoryDto;
  language: MaterialLanguageDto;
  declaredBytes: number;
  idempotencyKey: string;
  stagingKey: string;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const todayIst = getTodayIstIso(now);
  const expiresAt = new Date(now.getTime() + MATERIALS_POLICY.reservationTtlMs);
  const signedPutExpiresAt = new Date(
    now.getTime() + MATERIALS_POLICY.signedPutTtlSeconds * 1000
  );

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const existing = await tx.materialUploadReservation.findUnique({
            where: {
              ownerId_idempotencyKey: {
                ownerId: params.ownerId,
                idempotencyKey: params.idempotencyKey,
              },
            },
            include: { material: { select: { publicId: true } } },
          });
          if (existing) {
            return { existing };
          }

          const exam = await tx.exam.findUnique({
            where: { id: params.examId },
            select: { id: true },
          });
          if (!exam) throw new ExamValidationError("EXAM_NOT_FOUND");

          if (params.stageId) {
            const stage = await tx.examStage.findFirst({
              where: { id: params.stageId, examId: params.examId },
              select: { id: true },
            });
            if (!stage) throw new ExamValidationError("STAGE_EXAM_MISMATCH");
          }

          const evidence = await tx.examCompletionEvidence.findFirst({
            where: {
              examId: params.examId,
              stageId: params.stageId,
            },
            orderBy: { revision: "desc" },
          });

          const retention = computeMaterialRetention({
            uploadedAt: now,
            completedAt: evidence?.completedAt ?? null,
            completedDateIso: evidence?.completedDateIso ?? null,
            isDateOnly: evidence?.isDateOnly ?? true,
          });
          if (
            retention.accessExpiresAt &&
            retention.accessExpiresAt.getTime() <= now.getTime()
          ) {
            throw new ExamValidationError("EXAM_STAGE_ALREADY_COMPLETED");
          }

          const userLedgerId = `user:${params.ownerId}`;
          const globalLedger = await tx.materialQuotaLedger.upsert({
            where: { id: "global" },
            create: { id: "global" },
            update: {},
          });
          const userLedger = await tx.materialQuotaLedger.upsert({
            where: { id: userLedgerId },
            create: { id: userLedgerId, dailyIstDate: todayIst },
            update: {},
          });

          const currentAttempts =
            userLedger.dailyIstDate === todayIst ? userLedger.dailyAttempts : 0;
          if (currentAttempts >= MATERIALS_POLICY.maxDailyAttemptsPerUser) {
            throw new QuotaExceededError("DAILY_LIMIT_REACHED");
          }

          const userUsed = userLedger.activeBytes + userLedger.pendingBytes;
          if (
            userUsed + params.declaredBytes >
            MATERIALS_POLICY.maxActiveBytesPerUser
          ) {
            throw new QuotaExceededError("USER_STORAGE_QUOTA_EXCEEDED");
          }

          const globalUsed =
            globalLedger.activeBytes +
            globalLedger.pendingBytes +
            globalLedger.deletingBytes;
          if (
            globalUsed + params.declaredBytes >
            MATERIALS_POLICY.maxGlobalBytes
          ) {
            throw new QuotaExceededError("GLOBAL_STORAGE_QUOTA_EXCEEDED");
          }

          await tx.materialQuotaLedger.update({
            where: { id: userLedgerId },
            data: {
              pendingBytes: { increment: params.declaredBytes },
              dailyAttempts: currentAttempts + 1,
              dailyIstDate: todayIst,
            },
          });

          await tx.materialQuotaLedger.update({
            where: { id: "global" },
            data: {
              pendingBytes: { increment: params.declaredBytes },
            },
          });

          const material = await tx.communityMaterial.create({
            data: {
              uploaderId: params.ownerId,
              examId: params.examId,
              stageId: params.stageId,
              title: params.title,
              description: params.description,
              category: params.category,
              language: params.language,
              declaredBytes: params.declaredBytes,
              storageKey: params.stagingKey,
              status: "RESERVED",
              scanVerdict: "NOT_SCANNED",
              retentionState: retention.retentionState,
              policyVersion: MATERIALS_POLICY.policyVersion,
              accessExpiresAt: retention.accessExpiresAt,
              retentionDeadlineAt: retention.retentionDeadlineAt,
            },
          });

          const reservation = await tx.materialUploadReservation.create({
            data: {
              ownerId: params.ownerId,
              materialId: material.id,
              examId: params.examId,
              stageId: params.stageId,
              stagingKey: params.stagingKey,
              declaredBytes: params.declaredBytes,
              idempotencyKey: params.idempotencyKey,
              state: "PENDING",
              signedPutExpiresAt,
              expiresAt,
            },
          });

          return { reservation, materialPublicId: material.publicId };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
      );
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2034" &&
        attempt < 2
      ) {
        continue;
      }
      throw err;
    }
  }
  throw new Error("Quota reservation failed after retries");
}
