import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import { listOwnerMaterials } from "@/server/repositories/materials-repository";

export async function GET() {
  const gate = await requireMaterialsSession({
    requireOnboarded: true,
    rateLimitKey: "materials:me",
    rateLimitMax: 60,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("enabled");
  if (flagErr) return flagErr;

  try {
    const items = await listOwnerMaterials(gate.user.id);
    return materialsJson({ items }, 200);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
