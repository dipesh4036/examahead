import { z } from "zod";

export const MAX_MATERIAL_BYTES = 10 * 1024 * 1024; // 10 MiB

export const MATERIAL_CATEGORIES = [
  "NOTES",
  "SYLLABUS_GUIDE",
  "SOLVED_PAPER",
  "FORMULA_SHEET",
  "CURRENT_AFFAIRS",
  "OTHER",
] as const;

export const MATERIAL_LANGUAGES = ["EN", "GU", "BILINGUAL"] as const;

export const MATERIAL_REPORT_REASONS = [
  "COPYRIGHT",
  "PERSONAL_PII",
  "LEAKED_PAPER",
  "SPAM",
  "MISLEADING",
  "OTHER",
] as const;

export const createUploadReservationSchema = z
  .object({
    examId: z.string().trim().min(1).max(64),
    stageId: z.string().trim().min(1).max(64).optional().nullable(),
    title: z.string().trim().min(4).max(160),
    description: z.string().trim().max(500).optional().nullable(),
    category: z.enum(MATERIAL_CATEGORIES),
    language: z.enum(MATERIAL_LANGUAGES),
    declaredBytes: z.number().int().min(64).max(MAX_MATERIAL_BYTES),
    mimeType: z.literal("application/pdf"),
    permissionToShare: z.literal(true),
    noPiiAttestation: z.literal(true),
    idempotencyKey: z.string().trim().min(8).max(128),
  })
  .strict();

export const reportMaterialSchema = z
  .object({
    reason: z.enum(MATERIAL_REPORT_REASONS),
    note: z.string().trim().max(300).optional().nullable(),
  })
  .strict();

export const moderateMaterialSchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT", "HIDE"]),
    reasonCode: z.string().trim().min(2).max(64).optional().nullable(),
  })
  .strict();
