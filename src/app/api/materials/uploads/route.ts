import { createUploadReservationSchema } from "@/features/materials/schema";
import { readJsonWithLimit } from "@/lib/security";
import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import {
  initiateMaterialUpload,
  resolveProductionStorage,
} from "@/server/materials/service";

export async function POST(request: Request) {
  const gate = await requireMaterialsSession({
    requireOnboarded: true,
    requireMutationOrigin: request,
    rateLimitKey: "materials:upload-init",
    rateLimitMax: 15,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("uploadsEnabled");
  if (flagErr) return flagErr;

  const storage = resolveProductionStorage();
  if (!storage) {
    return materialsJson({ error: "STORAGE_UNCONFIGURED" }, 503);
  }

  const parsedJson = await readJsonWithLimit(request, 16_384);
  if (!parsedJson.ok) {
    return materialsJson({ error: parsedJson.error }, parsedJson.status);
  }

  const body = createUploadReservationSchema.safeParse(parsedJson.data);
  if (!body.success) {
    return materialsJson({ error: "VALIDATION_ERROR" }, 400);
  }

  try {
    const result = await initiateMaterialUpload({
      ownerId: gate.user.id,
      examId: body.data.examId,
      stageId: body.data.stageId ?? null,
      title: body.data.title,
      description: body.data.description ?? null,
      category: body.data.category,
      language: body.data.language,
      declaredBytes: body.data.declaredBytes,
      idempotencyKey: body.data.idempotencyKey,
      storage,
    });
    return materialsJson(result, 201);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
