import { describe, expect, it, mock } from "bun:test";

// Mock server-only so source-level imports that include it remain safe in bun:test.
mock.module("server-only", () => ({}));
import { getProductionFeatureControls } from "@/lib/feature-controls";
import {
  GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY,
  isAutomatedIngestionAllowed,
  isGeminiProcessingAllowedForSource,
  isPdfProcessingAllowed,
} from "@/server/compliance/source-registry";
import { redactSensitiveTextForAi } from "@/server/extraction/gemini-extractor";
import { isEmergencyUnpublished } from "@/server/repositories/recruitment-repository";
import { isAtLeast18YearsOld, onboardingSchema } from "@/features/onboarding/schema";
import { reportSubmissionSchema } from "@/app/api/reports/route";
import { EXAMAHEAD_INDEPENDENCE_DISCLAIMER } from "@/components/layout/site-footer";

describe("Phase 13.6.1: Legal Compliance, Privacy & Security Hardening", () => {
  it("enforces fail-closed production feature controls by default (registration closed by default)", () => {
    const controls = getProductionFeatureControls({});
    expect(controls.sourceIngestionEnabled).toBe(false);
    expect(controls.restrictedSourcePublicationEnabled).toBe(false);
    expect(controls.pdfDownloadEnabled).toBe(false);
    expect(controls.ocrProcessingEnabled).toBe(false);
    expect(controls.geminiProcessingEnabled).toBe(false);
    expect(controls.communityUploadsEnabled).toBe(false);
    expect(controls.communityDownloadsEnabled).toBe(false);
    expect(controls.publicRegistrationEnabled).toBe(false);
  });

  it("classifies GPSC and TLS-failing sources accurately and blocks restricted automated processing", () => {
    expect(GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY.GPSC.reproductionPermission).toBe("RESTRICTED");
    expect(GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY.GPSC.hyperlinkingPermission).toBe("ALLOWED");
    expect(GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY.GPRB.automatedAccessPermission).toBe("RESTRICTED");
    expect(GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY.SEB.automatedAccessPermission).toBe("RESTRICTED");
    expect(GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY.MUNICIPAL.automatedAccessPermission).toBe("RESTRICTED");

    const allEnabledEnv = {
      SOURCE_INGESTION_ENABLED: "true",
      PDF_DOWNLOAD_ENABLED: "true",
      GEMINI_PROCESSING_ENABLED: "true",
    };
    expect(isAutomatedIngestionAllowed("GPSC", allEnabledEnv)).toBe(false);
    expect(isPdfProcessingAllowed("GPSC", allEnabledEnv)).toBe(false);
    expect(isGeminiProcessingAllowedForSource("GPSC", allEnabledEnv)).toBe(false);
    expect(isAutomatedIngestionAllowed("GPRB", allEnabledEnv)).toBe(false);
  });

  it("redacts personal and confidential identifiers before external Gemini processing", () => {
    const raw =
      "Contact candidate@example.com or 9876543210, Aadhaar 1234 5678 9012, PAN ABCDE1234F, https://example.gov.in?token=secret123";
    const redacted = redactSensitiveTextForAi(raw);
    expect(redacted).not.toContain("candidate@example.com");
    expect(redacted).not.toContain("9876543210");
    expect(redacted).not.toContain("1234 5678 9012");
    expect(redacted).not.toContain("ABCDE1234F");
    expect(redacted).not.toContain("secret123");
    expect(redacted).toContain("[REDACTED_EMAIL]");
    expect(redacted).toContain("[REDACTED_PHONE]");
  });

  it("enforces DPDP Act Section 9 minor safeguard (rejects onboarding under 18)", () => {
    const now = new Date("2026-12-21T00:00:00Z");
    expect(isAtLeast18YearsOld("2010-01-01", now)).toBe(false);
    expect(isAtLeast18YearsOld("2000-05-15", now)).toBe(true);

    const minorPayload = onboardingSchema.safeParse({
      fullName: "Minor Candidate",
      dateOfBirth: "2012-06-01",
      reservationCategory: "General",
      gujaratDomicile: true,
      educations: [{ level: "SSC", degree: "10th Pass" }],
      privacyConsent: true,
    });
    expect(minorPayload.success).toBe(false);
  });

  it("detects emergency unpublished records without deleting production data", () => {
    expect(isEmergencyUnpublished(null)).toBe(false);
    expect(isEmergencyUnpublished([])).toBe(false);
    expect(isEmergencyUnpublished({ _unpublish: { unpublished: false } })).toBe(false);
    expect(
      isEmergencyUnpublished({
        _unpublish: { unpublished: true, reason: "Copyright takedown" },
      })
    ).toBe(true);
  });

  it("validates compliance reports and blocks honeypot spam", () => {
    const spam = reportSubmissionSchema.safeParse({
      category: "COPYRIGHT_COMPLAINT",
      description: "Valid length description for testing spam trap.",
      website: "https://spam.example.com",
    });
    expect(spam.success).toBe(false);

    const valid = reportSubmissionSchema.safeParse({
      category: "INCORRECT_ELIGIBILITY_OR_DATES",
      recruitmentSlug: "gpsc-ae-civil-2026",
      description: "Application closing date in summary differs from official PDF.",
      contactEmail: "reader@example.com",
      website: "",
    });
    expect(valid.success).toBe(true);
  });

  it("preserves exact government independence disclaimer text", () => {
    expect(EXAMAHEAD_INDEPENDENCE_DISCLAIMER).toBe(
      "ExamAhead is an independent educational information platform. It is not affiliated with, endorsed by, or operated by any government authority. Always verify information through official notifications before applying."
    );
  });
});
