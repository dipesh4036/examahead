import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import { requestOwnMaterialDeletion } from "@/server/materials/service";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireMaterialsSession({
    requireOnboarded: true,
    requireMutationOrigin: request,
    rateLimitKey: "materials:delete",
    rateLimitMax: 20,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("enabled");
  if (flagErr) return flagErr;

  const { id } = await context.params;
  try {
    const result = await requestOwnMaterialDeletion({
      publicId: id,
      ownerId: gate.user.id,
    });
    return materialsJson(result, 200);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
