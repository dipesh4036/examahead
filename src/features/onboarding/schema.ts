import { z } from "zod";

export const educationEntrySchema = z.object({
  level: z.string().max(80).optional().default(""),
  degree: z.string().max(120).optional().default(""),
  specialization: z.string().max(120).optional().default(""),
  passingYear: z
    .string()
    .regex(/^(\d{4})?$/, "Passing year must be 4 digits")
    .optional()
    .default(""),
});

export const workExperienceEntrySchema = z.object({
  role: z.string().min(1, "Role is required").max(120),
  organization: z.string().max(120).optional().default(""),
  years: z.number().min(0).max(50).optional().nullable(),
  isCurrent: z.boolean().optional().default(false),
});

export const certificationEntrySchema = z.object({
  name: z.string().min(1, "Certification name is required").max(120),
  issuer: z.string().max(120).optional().default(""),
  year: z
    .string()
    .regex(/^(\d{4})?$/, "Year must be 4 digits")
    .optional()
    .default(""),
});

export function isAtLeast18YearsOld(dobIso: string, now: Date = new Date()): boolean {
  if (!dobIso) return true;
  const parsed = new Date(`${dobIso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  const cutoff = new Date(
    Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate())
  );
  return parsed <= cutoff;
}

export const onboardingSchema = z.object({
  // Step 1 — Personal
  fullName: z
    .string()
    .trim()
    .max(120)
    .refine((val) => val.length === 0 || val.length >= 2, {
      message: "Full name must be at least 2 characters",
    })
    .optional()
    .default(""),
  dateOfBirth: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Use YYYY-MM-DD format")
    .refine(
      (val) => !val || isAtLeast18YearsOld(val),
      "Users under 18 require verifiable parental consent under the DPDP Act, 2023."
    )
    .optional()
    .default(""),
  gender: z
    .enum(["male", "female", "other", "prefer_not_to_say", ""])
    .optional()
    .default(""),
  reservationCategory: z
    .enum(["General", "EWS", "SEBC", "SC", "ST", ""])
    .optional()
    .default(""),
  gujaratDomicile: z.boolean().optional().default(true),

  // Step 2 — Education
  educations: z.array(educationEntrySchema).optional().default([]),

  // Step 3 — Experience & Skills
  workExperiences: z.array(workExperienceEntrySchema).optional().default([]),
  computerQualification: z.string().max(200).optional().default(""),
  languages: z.string().max(200).optional().default(""),
  certifications: z.array(certificationEntrySchema).optional().default([]),

  // Step 4 — Preferences
  preferredAuthorities: z.array(z.string().max(40)).optional().default([]),
  examCategories: z.array(z.string().max(60)).optional().default([]),
  jobClasses: z.array(z.string().max(20)).optional().default([]),
  preferredLocations: z.array(z.string().max(60)).optional().default([]),

  // Preferred UI language for notifications/personalization
  language: z.enum(["en", "gu"]).optional().default("en"),

  // Step 5 — Consent (required)
  privacyConsent: z.literal(true, {
    message: "Please accept the privacy notice to complete onboarding.",
  }),
});

export type OnboardingPayload = z.infer<typeof onboardingSchema>;

export const profileUpdateSchema = onboardingSchema.omit({
  privacyConsent: true,
});
export type ProfileUpdatePayload = z.infer<typeof profileUpdateSchema>;
