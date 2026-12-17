import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import {
  getSignedDownloadForMaterial,
  resolveProductionStorage,
} from "@/server/materials/service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireMaterialsSession({
    requireOnboarded: true,
    rateLimitKey: "materials:download",
    rateLimitMax: 30,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("downloadsEnabled");
  if (flagErr) return flagErr;

  const storage = resolveProductionStorage();
  if (!storage) {
    return materialsJson({ error: "STORAGE_UNCONFIGURED" }, 503);
  }

  const { id } = await context.params;
  try {
    const signed = await getSignedDownloadForMaterial({
      publicId: id,
      storage,
    });
    return materialsJson(signed, 200);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
