import { describe, expect, it } from "bun:test";
import { isDatabaseConfigured } from "@/lib/env";
import { geminiExtractionSchema } from "@/server/extraction/schema";
import {
  acquireIngestionLease,
  releaseIngestionLease,
  verifyIngestionLeaseOwner,
} from "@/server/ingestion/pipeline";
import { downloadOfficialPdfSafely } from "@/server/sources/http-client";
import { validateExtractedRecruitment } from "@/server/validation/cross-check";

describe("Phase 10.3 production-grade tests", () => {
  it("fails closed when DNS lookup fails, returns empty, or resolves to private IP", async () => {
    const rPrivate = await downloadOfficialPdfSafely(
      "https://gpsc.gujarat.gov.in/Documents/test.pdf",
      { dnsLookup: async () => [{ address: "127.0.0.1" }] },
    );
    expect(rPrivate.ok).toBe(false);

    const rEmpty = await downloadOfficialPdfSafely(
      "https://gpsc.gujarat.gov.in/Documents/test.pdf",
      { dnsLookup: async () => [] },
    );
    expect(rEmpty.ok).toBe(false);

    const rThrow = await downloadOfficialPdfSafely(
      "https://gpsc.gujarat.gov.in/Documents/test.pdf",
      {
        dnsLookup: async () => {
          throw new Error("ENOTFOUND");
        },
      },
    );
    expect(rThrow.ok).toBe(false);
  });

  it("keeps record NEEDS_REVIEW for AI extraction while marking corroborated deadline verified in fieldEvidence", () => {
    const res = validateExtractedRecruitment(
      {
        adNumber: "66/2026-27",
        title: "Superintending Engineer (Civil)",
        qualificationSummary: "BE Civil",
        minAge: 21,
        maxAgeGeneral: 45,
        ageCutoffDateIso: "2026-12-15",
        reservationNote: null,
        vacanciesTotal: 1,
        salaryDisplay: "Level 12",
        generalFee: "100",
        reservedFee: null,
        applicationStartIso: "2026-12-01",
        applicationDeadlineIso: "2026-12-15",
        feeDeadlineIso: null,
        examDateIso: null,
        selectionStages: [],
        syllabusTopics: [],
        pdfPageEvidence: "Page 1, 3",
        uncertainFields: [],
      },
      "2026-12-15",
      "https://gpsc.gujarat.gov.in/Documents/66.pdf",
    );

    expect(res.verificationState).toBe("NEEDS_REVIEW");
    const deadlineEvidence = res.fieldEvidence.find(
      (f) => f.field === "applicationDeadlineIso",
    );
    const salaryEvidence = res.fieldEvidence.find(
      (f) => f.field === "salaryDisplay",
    );
    expect(deadlineEvidence?.status).toBe("verified");
    expect(salaryEvidence?.status).toBe("extracted");
  });

  it("extracts ageCutoffDateIso independently from applicationDeadlineIso in schema v2", () => {
    const parsed = geminiExtractionSchema.safeParse({
      adNumber: "66/2026-27",
      title: "Test Post",
      qualificationSummary: "Graduate",
      minAge: 20,
      maxAgeGeneral: 35,
      ageCutoffDateIso: "2026-07-01",
      reservationNote: null,
      vacanciesTotal: 10,
      salaryDisplay: "Level 10",
      generalFee: "100",
      applicationStartIso: "2026-12-01",
      applicationDeadlineIso: "2026-12-20",
      feeDeadlineIso: null,
      examDateIso: null,
      selectionStages: [],
      syllabusTopics: [],
      pdfPageEvidence: "Page 1",
      uncertainFields: [],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.ageCutoffDateIso).toBe("2026-07-01");
      expect(parsed.data.applicationDeadlineIso).toBe("2026-12-20");
    }
  });

  it("allows only one concurrent worker to acquire the atomic PostgreSQL lease", async () => {
    if (!isDatabaseConfigured()) return;
    const w1 = `test-w1-${Date.now()}`;
    const w2 = `test-w2-${Date.now()}`;
    await releaseIngestionLease(w1);
    const [g1, g2] = await Promise.all([
      acquireIngestionLease(w1, 30_000),
      acquireIngestionLease(w2, 30_000),
    ]);
    expect([g1, g2].filter(Boolean)).toHaveLength(1);
    const winner = g1 ? w1 : w2;
    const loser = g1 ? w2 : w1;
    expect(await verifyIngestionLeaseOwner(winner)).toBe(true);
    expect(await verifyIngestionLeaseOwner(loser)).toBe(false);
    await releaseIngestionLease(winner);
  });
});
