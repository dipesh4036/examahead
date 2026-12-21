import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { extractDeterministicRecruitmentFields } from "@/server/extraction/deterministic-parser";

export interface FieldCoverageSnapshot {
  totalRecruitments: number;
  vacanciesTotal: number;
  educationSummary: number;
  ageLimits: number;
  salary: number;
  fees: number;
  appStart: number;
  appClose: number;
  feeDate: number;
  examDate: number;
}

export async function measureRecruitmentFieldCoverage(): Promise<FieldCoverageSnapshot> {
  if (!isDatabaseConfigured()) {
    return {
      totalRecruitments: 0,
      vacanciesTotal: 0,
      educationSummary: 0,
      ageLimits: 0,
      salary: 0,
      fees: 0,
      appStart: 0,
      appClose: 0,
      feeDate: 0,
      examDate: 0,
    };
  }
  const rows = await prisma.recruitment.findMany({
    include: {
      vacancy: true,
      eligibilityRule: true,
      salary: true,
      applicationFee: true,
      importantDates: true,
    },
  });
  return {
    totalRecruitments: rows.length,
    vacanciesTotal: rows.filter((r) => r.vacancy?.total != null).length,
    educationSummary: rows.filter((r) => Boolean(r.eligibilityRule?.educationSummary)).length,
    ageLimits: rows.filter(
      (r) => r.eligibilityRule?.minAge != null || r.eligibilityRule?.maxAgeGeneral != null
    ).length,
    salary: rows.filter(
      (r) => Boolean(r.salary?.displayLabel || r.salary?.regularPayScale || r.salary?.monthlyMin)
    ).length,
    fees: rows.filter(
      (r) => Boolean(r.applicationFee?.generalFee || r.applicationFee?.reservedFee)
    ).length,
    appStart: rows.filter((r) =>
      r.importantDates.some((d) => d.kind === "application_start")
    ).length,
    appClose: rows.filter((r) =>
      r.importantDates.some((d) => d.kind === "application_close")
    ).length,
    feeDate: rows.filter((r) =>
      r.importantDates.some((d) => d.kind === "fee_deadline" || d.kind === "fee_last_date")
    ).length,
    examDate: rows.filter((r) =>
      r.importantDates.some((d) => d.kind === "exam" || d.kind === "exam_date")
    ).length,
  };
}

/**
 * Idempotent, non-destructive recovery pass for an isolated/local DB.
 * Never overwrites VERIFIED records or already-populated non-null fields.
 */
export async function runIdempotentRecruitmentRecovery(): Promise<{
  scanned: number;
  recoveredCount: number;
  before: FieldCoverageSnapshot;
  after: FieldCoverageSnapshot;
}> {
  const before = await measureRecruitmentFieldCoverage();
  const rows = await prisma.recruitment.findMany({
    include: {
      vacancy: true,
      eligibilityRule: true,
      salary: true,
      applicationFee: true,
      importantDates: true,
    },
  });

  let recoveredCount = 0;

  for (const row of rows) {
    if (row.verificationState === "VERIFIED") continue;
    const combinedText = [row.title, row.titleGu, row.description]
      .filter(Boolean)
      .join("\n");
    if (!combinedText.trim()) continue;

    const extracted = extractDeterministicRecruitmentFields(combinedText);
    let touched = false;

    if (!row.vacancy && extracted.vacanciesTotal !== null) {
      await prisma.vacancy.create({
        data: {
          recruitmentId: row.id,
          total: extracted.vacanciesTotal,
          general: extracted.vacancyGeneral,
          ews: extracted.vacancyEws,
          sebc: extracted.vacancySebc,
          sc: extracted.vacancySc,
          st: extracted.vacancySt,
        },
      });
      touched = true;
    }

    if (
      !row.eligibilityRule &&
      (extracted.qualificationSummary ||
        extracted.minAge !== null ||
        extracted.maxAgeGeneral !== null)
    ) {
      await prisma.eligibilityRule.create({
        data: {
          recruitmentId: row.id,
          educationSummary: extracted.qualificationSummary,
          minAge: extracted.minAge,
          maxAgeGeneral: extracted.maxAgeGeneral,
        },
      });
      touched = true;
    }

    if (!row.salary && extracted.salaryDisplay) {
      await prisma.salary.create({
        data: {
          recruitmentId: row.id,
          displayLabel: extracted.salaryDisplay,
          monthlyMin: extracted.monthlyNumericMin,
          fixedPayPeriod: extracted.fixedPayPeriod,
          regularPayScale: extracted.regularPayScale,
        },
      });
      touched = true;
    }

    if (!row.applicationFee && (extracted.generalFee || extracted.reservedFee)) {
      await prisma.applicationFee.create({
        data: {
          recruitmentId: row.id,
          generalFee: extracted.generalFee ?? "Refer official notification",
          reservedFee: extracted.reservedFee ?? "Refer official notification",
          refundPolicy: "As per authority rules",
        },
      });
      touched = true;
    }

    const existingKinds = new Set(row.importantDates.map((d) => d.kind));
    const datePairs: Array<[string, string | null]> = [
      ["application_start", extracted.applicationStartIso],
      ["application_close", extracted.applicationDeadlineIso],
      ["fee_deadline", extracted.feeDeadlineIso],
      ["exam", extracted.examDateIso],
    ];
    for (const [kind, iso] of datePairs) {
      if (iso && !existingKinds.has(kind)) {
        await prisma.importantDate.create({
          data: {
            recruitmentId: row.id,
            kind,
            dateIso: iso,
            certainty: "tentative",
          },
        });
        touched = true;
      }
    }

    if (touched) recoveredCount++;
  }

  const after = await measureRecruitmentFieldCoverage();
  return { scanned: rows.length, recoveredCount, before, after };
}
