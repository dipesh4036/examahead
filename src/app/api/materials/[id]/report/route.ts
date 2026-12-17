import { reportMaterialSchema } from "@/features/materials/schema";
import { prisma } from "@/lib/db";
import { readJsonWithLimit } from "@/lib/security";
import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import { isMaterialAvailable } from "@/server/materials/expiry";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireMaterialsSession({
    requireOnboarded: true,
    requireMutationOrigin: request,
    rateLimitKey: "materials:report",
    rateLimitMax: 10,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("enabled");
  if (flagErr) return flagErr;

  const parsedJson = await readJsonWithLimit(request, 8192);
  if (!parsedJson.ok) {
    return materialsJson({ error: parsedJson.error }, parsedJson.status);
  }

  const body = reportMaterialSchema.safeParse(parsedJson.data);
  if (!body.success) {
    return materialsJson({ error: "VALIDATION_ERROR" }, 400);
  }

  const { id } = await context.params;
  try {
    const mat = await prisma.communityMaterial.findUnique({
      where: { publicId: id },
      select: {
        id: true,
        status: true,
        scanVerdict: true,
        accessExpiresAt: true,
        retentionDeadlineAt: true,
      },
    });
    if (!mat || !isMaterialAvailable(mat)) {
      return materialsJson({ error: "NOT_FOUND" }, 404);
    }

    await prisma.materialReport.upsert({
      where: {
        materialId_reporterId: {
          materialId: mat.id,
          reporterId: gate.user.id,
        },
      },
      create: {
        materialId: mat.id,
        reporterId: gate.user.id,
        reason: body.data.reason,
        note: body.data.note ?? null,
      },
      update: {
        reason: body.data.reason,
        note: body.data.note ?? null,
      },
    });

    return materialsJson({ reported: true }, 201);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
