import { z } from "zod";

export const EXTRACTION_SCHEMA_VERSION = "v2";

const isoDateNullable = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable()
  .catch(null);

export const geminiExtractionSchema = z.object({
  adNumber: z.string().nullable(),
  title: z.string().min(1),
  qualificationSummary: z.string().nullable(),
  minAge: z.number().int().min(14).max(70).nullable(),
  maxAgeGeneral: z.number().int().min(14).max(80).nullable(),
  ageCutoffDateIso: isoDateNullable.optional().default(null),
  reservationNote: z.string().nullable(),
  vacanciesTotal: z.number().int().min(1).nullable(),
  salaryDisplay: z.string().nullable(),
  generalFee: z.string().nullable(),
  reservedFee: z.string().nullable().optional().default(null),
  applicationStartIso: isoDateNullable,
  applicationDeadlineIso: isoDateNullable,
  feeDeadlineIso: isoDateNullable,
  examDateIso: isoDateNullable,
  selectionStages: z.array(z.string()).default([]),
  syllabusTopics: z.array(z.string()).default([]),
  pdfPageEvidence: z.string().nullable(),
  uncertainFields: z.array(z.string()).default([]),
});

export type GeminiExtractionOutput = z.infer<typeof geminiExtractionSchema>;
