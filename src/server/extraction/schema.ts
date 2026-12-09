import { z } from "zod";

export const geminiExtractionSchema = z.object({
  adNumber: z.string().nullable(),
  title: z.string().min(1),
  qualificationSummary: z.string().nullable(),
  minAge: z.number().int().nullable(),
  maxAgeGeneral: z.number().int().nullable(),
  reservationNote: z.string().nullable(),
  vacanciesTotal: z.number().int().nullable(),
  salaryDisplay: z.string().nullable(),
  generalFee: z.string().nullable(),
  applicationStartIso: z.string().nullable(),
  applicationDeadlineIso: z.string().nullable(),
  feeDeadlineIso: z.string().nullable(),
  examDateIso: z.string().nullable(),
  selectionStages: z.array(z.string()).default([]),
  syllabusTopics: z.array(z.string()).default([]),
  pdfPageEvidence: z.string().nullable(),
  uncertainFields: z.array(z.string()).default([]),
});

export type GeminiExtractionOutput = z.infer<typeof geminiExtractionSchema>;
