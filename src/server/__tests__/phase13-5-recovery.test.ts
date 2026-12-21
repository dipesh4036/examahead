import { describe, expect, it } from "bun:test";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { extractDeterministicRecruitmentFields } from "@/server/extraction/deterministic-parser";
import { extractRecruitmentFromPdfText } from "@/server/extraction/gemini-extractor";
import { runIdempotentRecruitmentRecovery } from "@/server/ingestion/recovery";

const SAMPLE_ENGLISH_NOTICE = `
Gujarat Subordinate Service Selection Board (GSSSB)
Advt. No. 212/2025-26 — Junior Clerk, Class III
Total Vacancies: 125
General: 52, EWS: 12, SEBC: 34, SC: 9, ST: 18
Qualification: Bachelor's Degree from a recognized university.
Age limit: 20 to 35 years. Age relaxation as per Gujarat Govt rules.
Fixed pay: Rs. 26,000 per month for 5 years. Pay scale: Level-4 (25500-81100).
General fee: Rs. 500. Reserved fee: Rs. 400.
Application start: 18-12-2026
Last date to apply: 31-12-2026
Fee deadline: 02-01-2027
Exam date: 15-02-2027
Selection: Preliminary Exam, Main Exam, Computer Proficiency Test, Document Verification.
Syllabus: Gujarati Grammar, English, General Knowledge, Reasoning.
`;

const SAMPLE_GUJARATI_NOTICE = `
ગુજરાત જાહેર સેવા આયોગ (GPSC)
મદદનીશ ઈજનેર (સિવિલ), વર્ગ-૨
કુલ જગ્યાઓ: ૪૨
બિનઅનામત: ૧૮, આર્થિક રીતે નબળા વર્ગ: ૪, સા.શૈ.પ.વ.: ૧૧, અનુસૂચિત જાતિ: ૩, અનુસૂચિત જનજાતિ: ૬
શૈક્ષણિક લાયકાત: સ્નાતક / B.E. Civil
વય મર્યાદા: ૨૧ થી ૩૫ વર્ષ (વય મર્યાદામાં છૂટછાટ નિયમોનુસાર).
ફિક્સ પગાર રૂ. ૪૦,૮૦૦/-
બિનઅનામત ફી: રૂ. ૧૦૦. અનામત ફી: રૂ. ૦
અરજી શરૂ તારીખ: ૦૧/૦૧/૨૦૨૭
અંતિમ તારીખ: ૨૦/૦૧/૨૦૨૭
પ્રાથમિક કસોટી અને રૂબરૂ મુલાકાત
`;

describe("Phase 13.5: Deterministic Parser & Idempotent Recovery", () => {
  it("extracts vacancies, qualification, age, salary, fees, dates, stages, and syllabus from English notices", () => {
    const out = extractDeterministicRecruitmentFields(SAMPLE_ENGLISH_NOTICE);
    expect(out.vacanciesTotal).toBe(125);
    expect(out.vacancyGeneral).toBe(52);
    expect(out.vacancyEws).toBe(12);
    expect(out.vacancySebc).toBe(34);
    expect(out.vacancySc).toBe(9);
    expect(out.vacancySt).toBe(18);
    expect(out.qualificationSummary).toBe("Bachelor's Degree (Graduate)");
    expect(out.minAge).toBe(20);
    expect(out.maxAgeGeneral).toBe(35);
    expect(out.salaryDisplay).toContain("26,000");
    expect(out.fixedPayPeriod).toBe("5 years");
    expect(out.generalFee).toBe("₹500");
    expect(out.reservedFee).toBe("₹400");
    expect(out.applicationStartIso).toBe("2026-12-18");
    expect(out.applicationDeadlineIso).toBe("2026-12-31");
    expect(out.feeDeadlineIso).toBe("2027-01-02");
    expect(out.examDateIso).toBe("2027-02-15");
    expect(out.selectionStages).toContain("Preliminary Exam");
    expect(out.selectionStages).toContain("Document Verification");
    expect(out.syllabusTopics.length).toBeGreaterThanOrEqual(3);
  });

  it("extracts Gujarati numerals, category vacancies, salary, fees, and dates accurately", () => {
    const out = extractDeterministicRecruitmentFields(SAMPLE_GUJARATI_NOTICE);
    expect(out.vacanciesTotal).toBe(42);
    expect(out.vacancyGeneral).toBe(18);
    expect(out.vacancyEws).toBe(4);
    expect(out.vacancySebc).toBe(11);
    expect(out.vacancySc).toBe(3);
    expect(out.vacancySt).toBe(6);
    expect(out.qualificationSummary).toBe("B.E. / B.Tech (Engineering Degree)");
    expect(out.minAge).toBe(21);
    expect(out.maxAgeGeneral).toBe(35);
    expect(out.monthlyNumericMin).toBe(40800);
    expect(out.generalFee).toBe("₹100");
    expect(out.applicationStartIso).toBe("2027-01-01");
    expect(out.applicationDeadlineIso).toBe("2027-01-20");
    expect(out.selectionStages).toContain("Preliminary Exam");
    expect(out.selectionStages).toContain("Interview");
  });

  it("uses deterministic parser fallback in extractRecruitmentFromPdfText when Gemini is unconfigured", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const res = await extractRecruitmentFromPdfText(SAMPLE_ENGLISH_NOTICE);
      expect(res.data).not.toBeNull();
      expect(res.data?.vacanciesTotal).toBe(125);
      expect(res.data?.applicationDeadlineIso).toBe("2026-12-31");
      expect(res.needsReview).toBe(true);
    } finally {
      if (prevKey) process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it("recovers missing fields idempotently on isolated DB without overwriting VERIFIED records", async () => {
    if (!isDatabaseConfigured()) return;

    const dsCode = `GSSSB-P135-${Date.now()}`;
    const auth = await prisma.recruitingAuthority.create({
      data: { code: dsCode, name: "GSSSB", portalUrl: "https://ojas.gujarat.gov.in" },
    });

    const unverifiedSlug = `phase13-5-recover-${Date.now()}`;
    const verifiedSlug = `phase13-5-verified-${Date.now()}`;

    await prisma.recruitment.create({
      data: {
        slug: unverifiedSlug,
        authorityId: auth.id,
        adNumber: `REC-${Date.now()}`,
        title: "Junior Clerk, Class III",
        department: "General Administration",
        description: SAMPLE_ENGLISH_NOTICE,
        sourceUrl: "https://gsssb.gujarat.gov.in/Notification",
        verificationState: "PENDING",
      },
    });

    const verifiedRec = await prisma.recruitment.create({
      data: {
        slug: verifiedSlug,
        authorityId: auth.id,
        adNumber: `VER-${Date.now()}`,
        title: "Verified Officer",
        department: "General Administration",
        description: SAMPLE_ENGLISH_NOTICE,
        sourceUrl: "https://gsssb.gujarat.gov.in/Notification",
        verificationState: "VERIFIED",
        vacancy: { create: { total: 99 } },
      },
    });

    try {
      const first = await runIdempotentRecruitmentRecovery();
      expect(first.after.vacanciesTotal).toBeGreaterThanOrEqual(first.before.vacanciesTotal + 1);
      expect(first.after.appClose).toBeGreaterThanOrEqual(first.before.appClose + 1);

      // Verified record must remain untouched (99, not 125)
      const verifiedVac = await prisma.vacancy.findUnique({
        where: { recruitmentId: verifiedRec.id },
      });
      expect(verifiedVac?.total).toBe(99);

      // Second run must be idempotent (0 new recoveries for the same records)
      const second = await runIdempotentRecruitmentRecovery();
      expect(second.recoveredCount).toBe(0);
    } finally {
      await prisma.recruitment.deleteMany({
        where: { slug: { in: [unverifiedSlug, verifiedSlug] } },
      });
      await prisma.recruitingAuthority.delete({ where: { id: auth.id } });
    }
  });
});
