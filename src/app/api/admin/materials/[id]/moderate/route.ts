import { moderateMaterialSchema } from "@/features/materials/schema";
import { readJsonWithLimit } from "@/lib/security";
import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import {
  moderateMaterial,
  resolveProductionStorage,
} from "@/server/materials/service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireMaterialsSession({
    requireAdmin: true,
    requireMutationOrigin: request,
    rateLimitKey: "materials:admin-moderate",
    rateLimitMax: 30,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("enabled");
  if (flagErr) return flagErr;

  const parsedJson = await readJsonWithLimit(request, 8192);
  if (!parsedJson.ok) {
    return materialsJson({ error: parsedJson.error }, parsedJson.status);
  }

  const body = moderateMaterialSchema.safeParse(parsedJson.data);
  if (!body.success) {
    return materialsJson({ error: "VALIDATION_ERROR" }, 400);
  }

  const { id } = await context.params;
  try {
    const result = await moderateMaterial({
      publicId: id,
      actorId: gate.user.id,
      action: body.data.action,
      reasonCode: body.data.reasonCode ?? null,
      storage: resolveProductionStorage(),
    });
    return materialsJson(result, 200);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
