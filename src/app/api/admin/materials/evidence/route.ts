import { z } from "zod";
import { prisma } from "@/lib/db";
import { readJsonWithLimit } from "@/lib/security";
import {
  handleMaterialsError,
  materialsJson,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import {
  listRecentCompletionEvidence,
  recordExamCompletionEvidence,
} from "@/server/materials/evidence";
import { getClamAvConfigFromEnv } from "@/server/materials/scanner/clamav";
import { resolveProductionStorage } from "@/server/materials/service";

const createEvidenceSchema = z
  .object({
    examId: z.string().trim().min(1).max(64),
    stageId: z.string().trim().min(1).max(64).optional().nullable(),
    authority: z.string().trim().min(2).max(64),
    evidenceType: z.enum([
      "OFFICIAL_NOTICE",
      "RESULT_FINAL",
      "CORRIGENDUM",
      "POSTPONED",
      "CANCELLED",
    ]),
    state: z.enum(["CONFIRMED", "TENTATIVE", "POSTPONED", "CANCELLED"]),
    completedDateIso: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .nullable(),
    sourceUrl: z.string().url().max(500),
    applyToAllStages: z.boolean().optional(),
  })
  .strict();

export async function GET() {
  const gate = await requireMaterialsSession({
    requireAdmin: true,
    rateLimitKey: "materials:admin-evidence-list",
    rateLimitMax: 60,
  });
  if (!gate.ok) return gate.response;

  try {
    const [items, scanBacklog, cleanupBacklog] = await Promise.all([
      listRecentCompletionEvidence(20),
      prisma.materialScanJob.count({
        where: { status: { in: ["PENDING", "CLAIMED"] } },
      }),
      prisma.materialCleanupJob.count({
        where: { status: { in: ["PENDING", "CLAIMED"] } },
      }),
    ]);
    return materialsJson(
      {
        items,
        health: {
          storageConfigured: Boolean(resolveProductionStorage()),
          scannerConfigured: Boolean(getClamAvConfigFromEnv()),
          scanBacklog,
          cleanupBacklog,
        },
      },
      200
    );
  } catch (err) {
    return handleMaterialsError(err);
  }
}

export async function POST(request: Request) {
  const gate = await requireMaterialsSession({
    requireAdmin: true,
    requireMutationOrigin: request,
    rateLimitKey: "materials:admin-evidence-write",
    rateLimitMax: 20,
  });
  if (!gate.ok) return gate.response;

  const parsedJson = await readJsonWithLimit(request, 8192);
  if (!parsedJson.ok) {
    return materialsJson({ error: parsedJson.error }, parsedJson.status);
  }

  const parsed = createEvidenceSchema.safeParse(parsedJson.data);
  if (!parsed.success) {
    return materialsJson({ error: "VALIDATION_ERROR" }, 400);
  }

  try {
    const result = await recordExamCompletionEvidence({
      examId: parsed.data.examId,
      stageId: parsed.data.stageId ?? null,
      authority: parsed.data.authority,
      evidenceType: parsed.data.evidenceType,
      state: parsed.data.state,
      completedAt: null,
      completedDateIso: parsed.data.completedDateIso ?? null,
      isDateOnly: true,
      sourceUrl: parsed.data.sourceUrl,
      reviewerId: gate.user.id,
      applyToAllStages: parsed.data.applyToAllStages ?? false,
    });
    return materialsJson(result, 201);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
