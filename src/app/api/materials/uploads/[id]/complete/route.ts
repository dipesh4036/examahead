import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import {
  completeMaterialUpload,
  resolveProductionStorage,
} from "@/server/materials/service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireMaterialsSession({
    requireOnboarded: true,
    requireMutationOrigin: request,
    rateLimitKey: "materials:upload-complete",
    rateLimitMax: 20,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("uploadsEnabled");
  if (flagErr) return flagErr;

  const storage = resolveProductionStorage();
  if (!storage) {
    return materialsJson({ error: "STORAGE_UNCONFIGURED" }, 503);
  }

  const { id } = await context.params;
  try {
    const result = await completeMaterialUpload({
      reservationId: id,
      ownerId: gate.user.id,
      storage,
    });
    return materialsJson(result, 200);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
