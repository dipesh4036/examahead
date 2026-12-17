import { NextRequest } from "next/server";
import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import { listAdminMaterials } from "@/server/repositories/materials-repository";

export async function GET(request: NextRequest) {
  const gate = await requireMaterialsSession({
    requireAdmin: true,
    rateLimitKey: "materials:admin-list",
    rateLimitMax: 60,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("enabled");
  if (flagErr) return flagErr;

  try {
    const sp = request.nextUrl.searchParams;
    const status = sp.get("status") ?? undefined;
    const scanVerdict = sp.get("scanVerdict") ?? undefined;
    const category = sp.get("category") ?? undefined;
    const examId = sp.get("examId") ?? undefined;
    const cursor = sp.get("cursor") ?? undefined;
    const rawLimit = Number(sp.get("limit") ?? "20");
    const limit = Number.isFinite(rawLimit) ? rawLimit : 20;
    const page = await listAdminMaterials({
      status,
      scanVerdict,
      category,
      examId,
      cursor,
      limit,
    });
    return materialsJson(page, 200);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
