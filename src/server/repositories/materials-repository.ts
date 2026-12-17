import {
  MaterialCategory,
  MaterialScanVerdict,
  MaterialStatus,
  Prisma,
} from "@prisma/client";
import type {
  AdminMaterialDto,
  MaterialCategoryDto,
  MaterialLanguageDto,
  OwnerMaterialDto,
  PublicMaterialDto,
} from "@/features/materials/types";
import { getTodayIstIso } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { computeMaterialRetention } from "@/server/materials/expiry";
import { MATERIALS_POLICY } from "@/server/materials/policy";

const ADMIN_STATUS_SET = new Set<string>(Object.values(MaterialStatus));
const ADMIN_VERDICT_SET = new Set<string>(Object.values(MaterialScanVerdict));
const ADMIN_CATEGORY_SET = new Set<string>(Object.values(MaterialCategory));

export async function listApprovedMaterials(options: {
  examId?: string;
  stageId?: string;
  category?: MaterialCategoryDto;
  language?: MaterialLanguageDto;
  q?: string;
  cursor?: string;
  limit?: number;
  now?: Date;
}): Promise<{ items: PublicMaterialDto[]; nextCursor: string | null }> {
  const now = options.now ?? new Date();
  const limit = Math.min(
    MATERIALS_POLICY.maxListLimit,
    Math.max(1, options.limit ?? MATERIALS_POLICY.defaultListLimit)
  );
  const query = options.q?.trim().slice(0, 80) ?? "";

  const rows = await prisma.communityMaterial.findMany({
    where: {
      status: "APPROVED",
      scanVerdict: "CLEAN",
      ...(options.examId ? { examId: options.examId } : {}),
      ...(options.stageId ? { stageId: options.stageId } : {}),
      ...(options.category ? { category: options.category } : {}),
      ...(options.language ? { language: options.language } : {}),
      AND: [
        { OR: [{ accessExpiresAt: null }, { accessExpiresAt: { gt: now } }] },
        ...(query
          ? [
              {
                OR: [
                  { title: { contains: query, mode: "insensitive" as const } },
                  {
                    description: {
                      contains: query,
                      mode: "insensitive" as const,
                    },
                  },
                ],
              },
            ]
          : []),
      ],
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

export async function listOwnerMaterialsPage(options: {
  userId: string;
  cursor?: string;
  limit?: number;
}): Promise<{ items: OwnerMaterialDto[]; nextCursor: string | null }> {
  if (!options.userId) return { items: [], nextCursor: null };
  const limit = Math.min(50, Math.max(1, options.limit ?? 20));
  const rows = await prisma.communityMaterial.findMany({
    where: {
      uploaderId: options.userId,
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
      title: r.title,
      category: r.category,
      language: r.language,
      byteSize: r.actualBytes ?? r.declaredBytes,
      status: r.status,
      scanVerdict: r.scanVerdict,
      moderationReasonCode: r.moderationReasonCode,
      createdAtIso: r.createdAt.toISOString(),
      accessExpiresAtIso: r.accessExpiresAt?.toISOString() ?? null,
    })),
    nextCursor: hasMore ? pageRows[pageRows.length - 1].publicId : null,
  };
}

export async function listOwnerMaterials(
  userId: string
): Promise<OwnerMaterialDto[]> {
  const page = await listOwnerMaterialsPage({ userId, limit: 50 });
  return page.items;
}

export async function listAdminMaterials(options?: {
  status?: string;
  scanVerdict?: string;
  category?: string;
  examId?: string;
  cursor?: string;
  limit?: number;
}): Promise<{ items: AdminMaterialDto[]; nextCursor: string | null }> {
  const limit = Math.min(50, Math.max(1, options?.limit ?? 20));
  const statusFilter =
    options?.status && ADMIN_STATUS_SET.has(options.status)
      ? (options.status as MaterialStatus)
      : undefined;
  const verdictFilter =
    options?.scanVerdict && ADMIN_VERDICT_SET.has(options.scanVerdict)
      ? (options.scanVerdict as MaterialScanVerdict)
      : undefined;
  const categoryFilter =
    options?.category && ADMIN_CATEGORY_SET.has(options.category)
      ? (options.category as MaterialCategory)
      : undefined;

  const rows = await prisma.communityMaterial.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(verdictFilter ? { scanVerdict: verdictFilter } : {}),
      ...(categoryFilter ? { category: categoryFilter } : {}),
      ...(options?.examId ? { examId: options.examId } : {}),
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
    ...(options?.cursor ? { cursor: { publicId: options.cursor }, skip: 1 } : {}),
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
      title: r.title,
      category: r.category,
      language: r.language,
      byteSize: r.actualBytes ?? r.declaredBytes,
      status: r.status,
      scanVerdict: r.scanVerdict,
      retentionState: r.retentionState,
      moderationReasonCode: r.moderationReasonCode,
      createdAtIso: r.createdAt.toISOString(),
      accessExpiresAtIso: r.accessExpiresAt?.toISOString() ?? null,
      retentionDeadlineAtIso: r.retentionDeadlineAt.toISOString(),
      reportCount: r._count.reports,
    })),
    nextCursor: hasMore ? pageRows[pageRows.length - 1].publicId : null,
  };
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
  requestFingerprint: string;
  stagingKey: string;
  reservedSealedKey: string;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const todayIst = getTodayIstIso(now);
  const expiresAt = new Date(now.getTime() + MATERIALS_POLICY.reservationTtlMs);
  const signedPutExpiresAt = new Date(
    now.getTime() + MATERIALS_POLICY.signedPutTtlSeconds * 1000
  );
  const stagingCleanupAfterAt = new Date(
    Math.max(expiresAt.getTime(), signedPutExpiresAt.getTime()) + 60_000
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
            cancelledOrPostponed:
              evidence?.state === "CANCELLED" || evidence?.state === "POSTPONED",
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

          const declaredBig = BigInt(params.declaredBytes);
          const userUsed = userLedger.activeBytes + userLedger.pendingBytes;
          if (
            userUsed + declaredBig >
            BigInt(MATERIALS_POLICY.maxActiveBytesPerUser)
          ) {
            throw new QuotaExceededError("USER_STORAGE_QUOTA_EXCEEDED");
          }

          const globalUsed =
            globalLedger.activeBytes +
            globalLedger.pendingBytes +
            globalLedger.deletingBytes;
          if (
            globalUsed + declaredBig >
            BigInt(MATERIALS_POLICY.maxGlobalBytes)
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
              evidenceRevision: evidence?.revision ?? null,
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
              reservedSealedKey: params.reservedSealedKey,
              declaredBytes: params.declaredBytes,
              idempotencyKey: params.idempotencyKey,
              requestFingerprint: params.requestFingerprint,
              state: "PENDING",
              signedPutExpiresAt,
              expiresAt,
              stagingCleanupAfterAt,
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
