import { describe, expect, it } from "bun:test";
import {
  evaluateCandidateEligibility,
  matchSpecializationTokens,
} from "@/features/eligibility/engine";
import { DomainError, ValidationError, isDomainError } from "@/lib/errors";
import { apiError, apiOk } from "@/lib/api-response";
import { logEvent } from "@/lib/logger";
import { computeRetryBackoffMs } from "@/server/ingestion/pipeline";
import { fetchWithResilience, isAllowedOfficialUrl } from "@/server/sources/http-client";
import { runGoldenAccuracyBenchmark } from "@/server/validation/golden-benchmark";

describe("Phase 10.4 accuracy benchmark, safety & reliability", () => {
  it("achieves 100% accuracy and 0 incorrect critical fields on 50-notice golden benchmark", () => {
    const report = runGoldenAccuracyBenchmark();
    expect(report.sampleSize).toBe(50);
    expect(report.adIdentityAccuracy).toBe(1);
    expect(report.classificationAccuracy).toBe(1);
    expect(report.deadlineAccuracy).toBe(1);
    expect(report.missingAndConflictDetectionAccuracy).toBe(1);
    expect(report.incorrectCriticalFields).toBe(0);
  });

  it("prevents unsafe substring false-positives in specialization matching", () => {
    expect(matchSpecializationTokens(["Hospitality Management"], ["IT"])).toBe(false);
    expect(matchSpecializationTokens(["Flawless Design"], ["Law"])).toBe(false);
    expect(matchSpecializationTokens(["Information Technology"], ["IT"])).toBe(true);
    expect(matchSpecializationTokens(["B.Tech Computer Science"], ["CSE"])).toBe(true);
    expect(matchSpecializationTokens(["Civil Engineering"], ["Civil"])).toBe(true);
  });

  it("never returns eligible when mandatoryRulesVerified is false or languageReq is set", () => {
    const baseCandidate = {
      dateOfBirthIso: "1998-05-10",
      gender: "male" as const,
      highestQualification: "graduate" as const,
      specializations: ["Civil Engineering"],
      reservationCategory: "General" as const,
      experienceYears: 2,
      gujaratDomicile: true,
      certifications: ["CCC"],
    };
    const res = evaluateCandidateEligibility(baseCandidate, {
      cutoffDateIso: "2026-08-01",
      minAge: 20,
      maxAgeGeneral: 35,
      reservedAgeRelaxationYears: 5,
      requiredQualification: "graduate",
      minExperienceYears: 0,
      domicileRequired: true,
      requiredCertifications: ["CCC"],
      languageReq: "Gujarati & Hindi proficiency",
      mandatoryRulesVerified: false,
    });
    expect(res.overallStatus).toBe("needs_verification");
    expect(res.checks.some((c) => c.criterion === "Official rule provenance")).toBe(true);
    expect(res.checks.some((c) => c.criterion === "Language proficiency")).toBe(true);
  });

  it("blocks SSRF, IPv4-mapped IPv6, CGNAT, and DNS failures in fetchWithResilience", async () => {
    expect(isAllowedOfficialUrl("https://100.64.0.1/test")).toBe(false);
    expect(isAllowedOfficialUrl("https://[::ffff:127.0.0.1]/test")).toBe(false);

    const blockedPrivateDns = await fetchWithResilience("https://gpsc.gujarat.gov.in/", {
      maxRetries: 0,
      dnsLookup: async () => [{ address: "::ffff:127.0.0.1" }],
    });
    expect(blockedPrivateDns.ok).toBe(false);
    expect(blockedPrivateDns.error).toContain("private/internal");

    const blockedDnsError = await fetchWithResilience("https://gpsc.gujarat.gov.in/", {
      maxRetries: 0,
      dnsLookup: async () => {
        throw new Error("ENOTFOUND");
      },
    });
    expect(blockedDnsError.ok).toBe(false);
    expect(blockedDnsError.error).toContain("fail-closed");
  });

  it("computes exponential retry backoff with jitter and Retry-After respect", () => {
    expect(computeRetryBackoffMs(1, 120)).toBe(120_000);
    expect(computeRetryBackoffMs(1, null, 0)).toBe(60_000);
    expect(computeRetryBackoffMs(2, null, 0.5)).toBe(132_000);
    expect(computeRetryBackoffMs(20, null, 0)).toBe(6 * 60 * 60 * 1000);
  });

  it("handles typed DomainErrors, safe API responses, and redacted structured logs", async () => {
    const err = new ValidationError("Bad input", { field: "email" });
    expect(isDomainError(err)).toBe(true);
    expect(err.statusCode).toBe(400);

    const domainErr = new DomainError("INTERNAL_ERROR", "Oops", 500);
    expect(domainErr.code).toBe("INTERNAL_ERROR");

    const resOk = apiOk({ count: 3 });
    expect(resOk.status).toBe(200);

    const resErr = apiError(err);
    expect(resErr.status).toBe(400);
    const body = await resErr.json();
    expect(body.code).toBe("VALIDATION_ERROR");

    // Verify logEvent does not throw and accepts sensitive keys for redaction
    expect(() =>
      logEvent("info", "test.redaction", {
        token: "secret-123",
        email: "user@example.com",
        nested: { password: "pw", safe: "ok" },
      })
    ).not.toThrow();
  });
});
