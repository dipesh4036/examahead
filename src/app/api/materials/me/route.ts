import { NextRequest } from "next/server";
import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import { listOwnerMaterialsPage } from "@/server/repositories/materials-repository";

export async function GET(request: NextRequest) {
  const gate = await requireMaterialsSession({
    requireOnboarded: true,
    rateLimitKey: "materials:me",
    rateLimitMax: 60,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("enabled");
  if (flagErr) return flagErr;

  try {
    const sp = request.nextUrl.searchParams;
    const rawLimit = Number(sp.get("limit") ?? "20");
    const limit = Number.isFinite(rawLimit) ? rawLimit : 20;
    const page = await listOwnerMaterialsPage({
      userId: gate.user.id,
      cursor: sp.get("cursor") ?? undefined,
      limit,
    });
    return materialsJson(page, 200);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
