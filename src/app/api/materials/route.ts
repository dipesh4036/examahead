import { NextRequest } from "next/server";
import {
  MATERIAL_CATEGORIES,
  MATERIAL_LANGUAGES,
} from "@/features/materials/schema";
import type {
  MaterialCategoryDto,
  MaterialLanguageDto,
} from "@/features/materials/types";
import {
  handleMaterialsError,
  materialsJson,
  requireFlaggedEnabled,
  requireMaterialsSession,
} from "@/server/materials/api-helpers";
import { listApprovedMaterials } from "@/server/repositories/materials-repository";

export async function GET(request: NextRequest) {
  const gate = await requireMaterialsSession({
    requireOnboarded: true,
    rateLimitKey: "materials:list",
    rateLimitMax: 60,
  });
  if (!gate.ok) return gate.response;

  const flagErr = requireFlaggedEnabled("enabled");
  if (flagErr) return flagErr;

  try {
    const sp = request.nextUrl.searchParams;
    const rawCat = sp.get("category");
    const rawLang = sp.get("language");
    const category =
      rawCat && MATERIAL_CATEGORIES.includes(rawCat as MaterialCategoryDto)
        ? (rawCat as MaterialCategoryDto)
        : undefined;
    const language =
      rawLang && MATERIAL_LANGUAGES.includes(rawLang as MaterialLanguageDto)
        ? (rawLang as MaterialLanguageDto)
        : undefined;
    const rawLimit = Number(sp.get("limit") ?? "20");
    const limit = Number.isFinite(rawLimit) ? rawLimit : 20;

    const result = await listApprovedMaterials({
      examId: sp.get("examId") ?? undefined,
      stageId: sp.get("stageId") ?? undefined,
      category,
      language,
      q: sp.get("q") ?? undefined,
      cursor: sp.get("cursor") ?? undefined,
      limit,
    });
    return materialsJson(result, 200);
  } catch (err) {
    return handleMaterialsError(err);
  }
}
