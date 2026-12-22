import { describe, expect, it, mock } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

// Mock server-only so source-level imports that include it remain safe in bun:test.
mock.module("server-only", () => ({}));

import { enforceSameOrigin, readJsonWithLimit, sanitizeCallbackUrl } from "@/lib/security";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { isAtLeast18YearsOld, onboardingSchema, profileUpdateSchema } from "@/features/onboarding/schema";
import {
  evaluateCandidateEligibility,
  toCandidateEligibilityInput,
} from "@/features/eligibility/engine";
import type { RecruitmentEligibilityRules } from "@/features/eligibility/types";

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(process.cwd(), relPath), "utf8");
}

function extractFunctionSlice(source: string, fnName: string, nextMarker?: string): string {
  const start = source.indexOf(`export async function ${fnName}`);
  expect(start).toBeGreaterThan(-1);
  if (!nextMarker) return source.slice(start);
  const end = source.indexOf(nextMarker, start + 1);
  return end > start ? source.slice(start, end) : source.slice(start);
}

describe("Phase 13.10: Auth/Profile Security, Onboarding, Eligibility & Privacy", () => {
  /**
   * REAL checks: these execute actual production logic (no mocks of the function under test).
   */
  describe("sanitizeCallbackUrl (REAL)", () => {
    it("allows safe internal callback paths", () => {
      expect(sanitizeCallbackUrl("/dashboard")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("/me/profile?tab=1")).toBe("/me/profile?tab=1");
      expect(sanitizeCallbackUrl("/jobs?authority=GSSSB#openings")).toBe(
        "/jobs?authority=GSSSB#openings"
      );
    });

    it("blocks external, protocol-relative, backslash, encoded-backslash, and malformed URLs", () => {
      expect(sanitizeCallbackUrl("https://evil.com")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("//evil.com")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("/\\evil.com")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("/foo\\bar")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("/foo%5cbar")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("/foo%5Cbar")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("javascript:alert(1)")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("")).toBe("/dashboard");
      expect(sanitizeCallbackUrl(null)).toBe("/dashboard");
      expect(sanitizeCallbackUrl(undefined)).toBe("/dashboard");
    });

    it("blocks auth-loop targets and oversized callback URLs", () => {
      expect(sanitizeCallbackUrl("/login")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("/auth/error?error=OAuthCallback")).toBe("/dashboard");
      expect(sanitizeCallbackUrl("/" + "a".repeat(1200))).toBe("/dashboard");
    });

    it("uses provided fallback when input is unsafe", () => {
      expect(sanitizeCallbackUrl("https://evil.com", "/me/profile")).toBe("/me/profile");
    });
  });

  /**
   * REAL checks: execute actual enforceSameOrigin() with real Request objects.
   */
  describe("enforceSameOrigin (REAL)", () => {
    it("rejects missing Origin/Referer", () => {
      const req = new Request("https://examahead.in/api/me/profile", {
        method: "PATCH",
        headers: { host: "examahead.in" },
      });
      expect(enforceSameOrigin(req)).toBe(false);
    });

    it("allows matching Origin host and matching Referer host", () => {
      const originReq = new Request("https://examahead.in/api/me/profile", {
        method: "PATCH",
        headers: {
          host: "examahead.in",
          origin: "https://examahead.in",
        },
      });
      expect(enforceSameOrigin(originReq)).toBe(true);

      const refererReq = new Request("https://examahead.in/api/me/profile", {
        method: "PATCH",
        headers: {
          host: "examahead.in",
          referer: "https://examahead.in/me/profile?tab=1",
        },
      });
      expect(enforceSameOrigin(refererReq)).toBe(true);
    });

    it("rejects mismatched Origin/Referer hosts", () => {
      const badOrigin = new Request("https://examahead.in/api/me/profile", {
        method: "PATCH",
        headers: {
          host: "examahead.in",
          origin: "https://evil.example.com",
        },
      });
      expect(enforceSameOrigin(badOrigin)).toBe(false);

      const badReferer = new Request("https://examahead.in/api/me/profile", {
        method: "PATCH",
        headers: {
          host: "examahead.in",
          referer: "https://evil.example.com/attack",
        },
      });
      expect(enforceSameOrigin(badReferer)).toBe(false);
    });

    it("prefers x-forwarded-host when present (REAL proxy-aware behavior)", () => {
      const req = new Request("https://internal/api/me/profile", {
        method: "PATCH",
        headers: {
          "x-forwarded-host": "examahead.in",
          host: "internal.local",
          origin: "https://examahead.in",
        },
      });
      expect(enforceSameOrigin(req)).toBe(true);
    });
  });

  /**
   * REAL checks: execute actual readJsonWithLimit() with real Request bodies.
   */
  describe("readJsonWithLimit (REAL)", () => {
    it("parses valid JSON payload", async () => {
      const req = new Request("https://examahead.in/api/me/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ fullName: "Test User" }),
      });
      const result = await readJsonWithLimit(req, 1024);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect((result.data as { fullName: string }).fullName).toBe("Test User");
      }
    });

    it("returns 400 for invalid JSON", async () => {
      const req = new Request("https://examahead.in/api/me/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: "{not-json",
      });
      const result = await readJsonWithLimit(req, 1024);
      expect(result).toEqual({ ok: false, status: 400, error: "Invalid JSON payload" });
    });

    it("returns 413 for oversized content-length", async () => {
      const req = new Request("https://examahead.in/api/me/profile", {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          "content-length": "9999",
        },
        body: JSON.stringify({ small: true }),
      });
      const result = await readJsonWithLimit(req, 128);
      expect(result).toEqual({ ok: false, status: 413, error: "Payload too large" });
    });

    it("returns 413 for oversized actual body when content-length is missing", async () => {
      const req = new Request("https://examahead.in/api/me/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ blob: "x".repeat(500) }),
      });
      const result = await readJsonWithLimit(req, 64);
      expect(result).toEqual({ ok: false, status: 413, error: "Payload too large" });
    });
  });

  /**
   * REAL checks: execute actual getProductionFeatureControls() with explicit env inputs.
   * No Google OAuth/network calls are made.
   */
  describe("Production feature controls (REAL)", () => {
    it("keeps public registration disabled by default and only enables with explicit true", () => {
      expect(getProductionFeatureControls({}).publicRegistrationEnabled).toBe(false);
      expect(
        getProductionFeatureControls({ PUBLIC_REGISTRATION_ENABLED: "false" }).publicRegistrationEnabled
      ).toBe(false);
      expect(
        getProductionFeatureControls({ PUBLIC_REGISTRATION_ENABLED: "1" }).publicRegistrationEnabled
      ).toBe(false);
      expect(
        getProductionFeatureControls({ PUBLIC_REGISTRATION_ENABLED: "true" }).publicRegistrationEnabled
      ).toBe(true);
    });

    it("keeps Phase 13.6.1 restricted flags fail-closed by default and only opens explicit gates", () => {
      // REAL: default env means every high-risk flag is closed.
      const defaults = getProductionFeatureControls({});
      expect(defaults.sourceIngestionEnabled).toBe(false);
      expect(defaults.restrictedSourcePublicationEnabled).toBe(false);
      expect(defaults.pdfDownloadEnabled).toBe(false);
      expect(defaults.ocrProcessingEnabled).toBe(false);
      expect(defaults.geminiProcessingEnabled).toBe(false);
      expect(defaults.communityUploadsEnabled).toBe(false);
      expect(defaults.communityDownloadsEnabled).toBe(false);
      expect(defaults.publicRegistrationEnabled).toBe(false);
      expect(defaults.webPushEnabled).toBe(false);

      // REAL: high-risk flags only enable when their explicit env gate is "true".
      const explicit = getProductionFeatureControls({
        SOURCE_INGESTION_ENABLED: "true",
        RESTRICTED_SOURCE_PUBLICATION_ENABLED: "true",
        PDF_DOWNLOAD_ENABLED: "true",
        OCR_PROCESSING_ENABLED: "true",
        GEMINI_PROCESSING_ENABLED: "true",
        MATERIALS_ENABLED: "true",
        MATERIALS_UPLOADS_ENABLED: "true",
        MATERIALS_DOWNLOADS_ENABLED: "true",
        WEB_PUSH_ENABLED: "true",
        VAPID_PUBLIC_KEY: "pub",
        VAPID_PRIVATE_KEY: "priv",
        PUBLIC_REGISTRATION_ENABLED: "false",
      });
      expect(explicit.publicRegistrationEnabled).toBe(false);
      expect(explicit.sourceIngestionEnabled).toBe(true);
      expect(explicit.restrictedSourcePublicationEnabled).toBe(true);
      expect(explicit.pdfDownloadEnabled).toBe(true);
      expect(explicit.ocrProcessingEnabled).toBe(true);
      expect(explicit.geminiProcessingEnabled).toBe(true);
      expect(explicit.communityUploadsEnabled).toBe(true);
      expect(explicit.communityDownloadsEnabled).toBe(true);
      expect(explicit.webPushEnabled).toBe(true);
    });

    it("keeps chained high-risk flags closed when parent gates are missing (REAL fail-closed dependency)", () => {
      const controls = getProductionFeatureControls({
        PDF_DOWNLOAD_ENABLED: "true",
        OCR_PROCESSING_ENABLED: "true",
        GEMINI_PROCESSING_ENABLED: "true",
        WEB_PUSH_ENABLED: "true",
      });
      expect(controls.sourceIngestionEnabled).toBe(false);
      expect(controls.pdfDownloadEnabled).toBe(false);
      expect(controls.ocrProcessingEnabled).toBe(false);
      expect(controls.geminiProcessingEnabled).toBe(false);
      expect(controls.webPushEnabled).toBe(false);
      expect(controls.publicRegistrationEnabled).toBe(false);
    });
  });

  /**
   * REAL checks: execute actual Zod schema and age guard.
   */
  describe("Onboarding schema / DPDP age gate (REAL)", () => {
    it("rejects minor DOB and accepts adult DOB", () => {
      const now = new Date("2026-12-21T00:00:00Z");
      expect(isAtLeast18YearsOld("2012-06-01", now)).toBe(false);
      expect(isAtLeast18YearsOld("2000-05-15", now)).toBe(true);

      const minor = onboardingSchema.safeParse({
        fullName: "Minor Candidate",
        dateOfBirth: "2012-06-01",
        reservationCategory: "General",
        gujaratDomicile: true,
        educations: [{ level: "SSC", degree: "10th Pass" }],
        privacyConsent: true,
      });
      expect(minor.success).toBe(false);

      const adult = onboardingSchema.safeParse({
        fullName: "Adult Candidate",
        dateOfBirth: "2000-05-15",
        reservationCategory: "General",
        gujaratDomicile: true,
        educations: [{ level: "Graduate", degree: "B.Com" }],
        privacyConsent: true,
      });
      expect(adult.success).toBe(true);
    });

    it("accepts optional/skip fields with consent and validates language enum", () => {
      const minimal = onboardingSchema.safeParse({
        fullName: "Skip User",
        reservationCategory: "General",
        gujaratDomicile: true,
        educations: [{ level: "SSC", degree: "10th Pass" }],
        privacyConsent: true,
      });
      expect(minimal.success).toBe(true);

      const badGender = onboardingSchema.safeParse({
        fullName: "Bad Gender",
        gender: "robot",
        reservationCategory: "General",
        gujaratDomicile: true,
        educations: [{ level: "SSC", degree: "10th Pass" }],
        privacyConsent: true,
      });
      expect(badGender.success).toBe(false);

      const badCategory = onboardingSchema.safeParse({
        fullName: "Bad Category",
        reservationCategory: "OBC",
        gujaratDomicile: true,
        educations: [{ level: "SSC", degree: "10th Pass" }],
        privacyConsent: true,
      });
      expect(badCategory.success).toBe(false);
    });

    it("does not collect Aadhaar/phone in onboarding/profile schemas (REAL schema shape)", () => {
      const schemaShape = Object.keys((onboardingSchema as unknown as { shape: Record<string, unknown> }).shape);
      const profileShape = Object.keys((profileUpdateSchema as unknown as { shape: Record<string, unknown> }).shape);
      const forbidden = ["aadhaar", "aadhar", "phone", "mobile", "phoneNumber", "mobileNumber"];
      for (const key of forbidden) {
        expect(schemaShape).not.toContain(key);
        expect(profileShape).not.toContain(key);
      }
    });
  });

  /**
   * REAL checks: execute actual eligibility engine.
   */
  describe("Eligibility engine (REAL)", () => {
    const completeRules: RecruitmentEligibilityRules = {
      minAge: 20,
      maxAgeGeneral: 35,
      cutoffDateIso: "2026-01-01",
      reservedAgeRelaxationYears: 5,
      categoryRelaxationYears: { EWS: 5, SEBC: 5, SC: 5, ST: 5 },
      maxAgeCap: 45,
      requiredQualification: "graduate",
      requiredSpecializations: undefined,
      minExperienceYears: null,
      domicileRequired: true,
      allowedGenders: undefined,
      physicalMedicalReq: null,
      allowedCategories: ["General", "EWS", "SEBC", "SC", "ST"],
      requiredCertifications: [],
      languageReq: null,
      mandatoryRulesVerified: true,
    };

    it("never returns eligible for incomplete profile (missing DOB/education/category)", () => {
      const incomplete = toCandidateEligibilityInput({
        dateOfBirth: null,
        reservationCategory: null,
        gujaratDomicile: null,
        educations: [],
      });
      const result = evaluateCandidateEligibility(incomplete, completeRules);
      expect(result.overallStatus).not.toBe("eligible");
      expect(result.overallStatus).toBe("needs_verification");
      expect(result.checks.some((c) => c.criterion === "Age on cutoff date" && c.status === "needs_verification")).toBe(true);
      expect(result.checks.some((c) => c.criterion === "Educational qualification" && c.status === "needs_verification")).toBe(true);
    });

    it("returns eligible for a verified complete profile that meets criteria", () => {
      const candidate = toCandidateEligibilityInput({
        dateOfBirth: "1998-01-01",
        gender: "male",
        reservationCategory: "General",
        gujaratDomicile: true,
        educations: [{ level: "graduate", degree: "B.A.", specialization: "Arts" }],
        workExperiences: [],
        certifications: [],
      });
      const result = evaluateCandidateEligibility(candidate, completeRules);
      expect(result.overallStatus).toBe("eligible");
      expect(result.checks.every((c) => c.status === "eligible")).toBe(true);
    });

    it("returns not_eligible when a mandatory criterion is definitively unmet", () => {
      const tooYoung = toCandidateEligibilityInput({
        dateOfBirth: "2010-01-01",
        gender: "male",
        reservationCategory: "General",
        gujaratDomicile: true,
        educations: [{ level: "graduate", degree: "B.Com", specialization: "Commerce" }],
      });
      const result = evaluateCandidateEligibility(tooYoung, completeRules);
      expect(result.overallStatus).toBe("not_eligible");
      expect(result.checks.some((c) => c.criterion === "Age on cutoff date" && c.status === "not_eligible")).toBe(true);
    });

    it("forces needs_verification when mandatory rules are not verified even if candidate matches", () => {
      const candidate = toCandidateEligibilityInput({
        dateOfBirth: "1998-01-01",
        gender: "male",
        reservationCategory: "General",
        gujaratDomicile: true,
        educations: [{ level: "graduate", degree: "B.A.", specialization: "Arts" }],
      });
      const result = evaluateCandidateEligibility(candidate, {
        ...completeRules,
        mandatoryRulesVerified: false,
      });
      expect(result.overallStatus).toBe("needs_verification");
      expect(
        result.checks.some(
          (c) => c.criterion === "Official rule provenance" && c.status === "needs_verification"
        )
      ).toBe(true);
    });
  });

  /**
   * MOCKED/STATIC source assertions: these do NOT execute DB or Auth.js runtime.
   * They verify critical security invariants are present in the actual source.
   * This avoids faking Google OAuth success or requiring a live database.
   */
  describe("DAL isolation & deletion (MOCKED/STATIC source assertions)", () => {
    const dalSource = readRepoFile("src/lib/dal.ts");

    it("scopes current candidate profile reads by authenticated userId", () => {
      const fn = extractFunctionSlice(dalSource, "getCurrentCandidateProfile", "export async function upsertCandidateProfileForUser");
      expect(fn).toContain("where: { userId }");
      expect(fn).toContain("findUnique");
      // Must not expose an unscoped profile query.
      expect(fn).not.toContain("findFirst({");
    });

    it("deletes account-scoped sessions/accounts/user data (and relies on cascade for profile data)", () => {
      const fn = extractFunctionSlice(dalSource, "deleteUserAccount");
      expect(fn).toContain("session.deleteMany({ where: { userId } })");
      expect(fn).toContain("account.deleteMany({ where: { userId } })");
      expect(fn).toContain("user.delete({ where: { id: userId } })");
      // Safety: no unscoped deleteMany/delete.
      expect(fn).not.toContain("deleteMany({ })");
      expect(fn).not.toContain("user.delete({ where: {}");
    });

    it("withdraws consent by clearing candidate profile data and resetting onboardingCompleted", () => {
      const fn = extractFunctionSlice(dalSource, "withdrawUserConsent", "export async function deleteUserAccount");
      expect(fn).toContain("candidateProfile.findUnique({");
      expect(fn).toContain("education.deleteMany({ where: { profileId: profile.id } })");
      expect(fn).toContain("workExperience.deleteMany({ where: { profileId: profile.id } })");
      expect(fn).toContain("certification.deleteMany({ where: { profileId: profile.id } })");
      expect(fn).toContain("candidateProfile.delete({ where: { userId } })");
      expect(fn).toContain("onboardingCompleted: false");
    });
  });

  /**
   * MOCKED/STATIC source assertions: we do not execute Auth.js/Google OAuth.
   * These verify the production config wiring in src/auth.ts.
   */
  describe("Auth configuration (MOCKED/STATIC source assertions, no OAuth execution)", () => {
    const authSource = readRepoFile("src/auth.ts");

    it("uses Google provider only when configured and sets /login + /auth/error pages", () => {
      expect(authSource).toContain("isGoogleOAuthConfigured()");
      expect(authSource).toContain("Google({");
      expect(authSource).toContain('signIn: "/login"');
      expect(authSource).toContain('error: "/auth/error"');
      // No credential/password provider should be present.
      expect(authSource).not.toContain("Credentials(");
      expect(authSource).not.toContain("providers: [Google(");
    });

    it("keeps sign-in fail-closed in production runtime when DB/auth secret are missing", () => {
      expect(authSource).toContain("isProductionRuntime");
      expect(authSource).toContain("(!isDatabaseConfigured() || !process.env.AUTH_SECRET)");
      expect(authSource).toContain("return false;");
    });
  });
});
