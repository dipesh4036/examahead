import type { SourceCode } from "@/server/sources/types";
import { validateExtractedRecruitment } from "@/server/validation/cross-check";
import { classifyDocumentKind } from "@/server/sources/adapters";
import { normalizeAdNumber } from "@/server/ingestion/pipeline";
import type { GeminiExtractionOutput } from "@/server/extraction/schema";

export interface GoldenBenchmarkCase {
  id: string;
  portal: SourceCode;
  title: string;
  expectedKind:
    | "recruitment"
    | "corrigendum"
    | "result"
    | "admit_card"
    | "answer_key"
    | "syllabus"
    | "notice";
  rawAdNumber: string;
  expectedNormalizedAd: string;
  htmlDeadlineIso: string | null;
  extracted: GeminiExtractionOutput;
  expectedDeadlineVerified: boolean;
  expectedIssueFields: string[];
}

function makeExtraction(
  overrides: Partial<GeminiExtractionOutput>
): GeminiExtractionOutput {
  return {
    adNumber: "GPSC/2026-27/01",
    title: "Assistant Engineer (Civil), Class-2",
    qualificationSummary: "B.E. / B.Tech (Civil)",
    minAge: 20,
    maxAgeGeneral: 35,
    ageCutoffDateIso: "2026-08-15",
    reservationNote: "5 years relaxation for SEBC/SC/ST",
    vacanciesTotal: 50,
    salaryDisplay: "₹44,900 - ₹1,42,400",
    generalFee: "100",
    reservedFee: "0",
    applicationStartIso: "2026-07-01",
    applicationDeadlineIso: "2026-07-31",
    feeDeadlineIso: "2026-07-31",
    examDateIso: null,
    selectionStages: ["Preliminary Exam", "Main Exam", "Interview"],
    syllabusTopics: ["Engineering Mechanics", "Structural Analysis"],
    pdfPageEvidence: "Page 1-2",
    uncertainFields: [],
    ...overrides,
  };
}

const PORTALS: SourceCode[] = ["GPSC", "GPSC_OJAS", "OJAS", "GSSSB", "GPSSB"];

const BASE_CASES: GoldenBenchmarkCase[] = [
  // 1-10: Corroborated & Gujarati/English recruitments
  {
    id: "GB-01",
    portal: "GPSC",
    title: "Gujarat Administrative Service, Class-1 & Class-2 Advt. No. 01/2026-27",
    expectedKind: "recruitment",
    rawAdNumber: "GPSC/202627/1",
    expectedNormalizedAd: "1/2026-27",
    htmlDeadlineIso: "2026-07-31",
    extracted: makeExtraction({ adNumber: "GPSC/202627/1" }),
    expectedDeadlineVerified: true,
    expectedIssueFields: [],
  },
  {
    id: "GB-02",
    portal: "GSSSB",
    title: "જાહેરાત ક્રમાંક: GSSSB/202627/210 — સિનિયર ક્લાર્ક વર્ગ-૩ ભરતી",
    expectedKind: "recruitment",
    rawAdNumber: "GSSSB/202627/210",
    expectedNormalizedAd: "210/2026-27",
    htmlDeadlineIso: "2026-08-20",
    extracted: makeExtraction({
      adNumber: "GSSSB/202627/210",
      title: "Senior Clerk Class-3 (સિનિયર ક્લાર્ક વર્ગ-૩)",
      applicationDeadlineIso: "2026-08-20",
      ageCutoffDateIso: "2026-08-20",
    }),
    expectedDeadlineVerified: true,
    expectedIssueFields: [],
  },
  {
    id: "GB-03",
    portal: "GPSSB",
    title: "GPSSB/202627/12 Talati cum Mantri Direct Recruitment Notification",
    expectedKind: "recruitment",
    rawAdNumber: "GPSSB/202627/12",
    expectedNormalizedAd: "12/2026-27",
    htmlDeadlineIso: "2026-09-10",
    extracted: makeExtraction({
      adNumber: "GPSSB/202627/12",
      qualificationSummary: "Higher Secondary (12th Pass) + CCC",
      applicationDeadlineIso: "2026-09-10",
      ageCutoffDateIso: "2026-09-10",
    }),
    expectedDeadlineVerified: true,
    expectedIssueFields: [],
  },
  {
    id: "GB-04",
    portal: "OJAS",
    title: "OJAS Recruitment Advt No. LRB/202627/05 Lokrakshak Constable",
    expectedKind: "recruitment",
    rawAdNumber: "LRB/202627/05",
    expectedNormalizedAd: "LRB/202627/05",
    htmlDeadlineIso: "2026-08-30",
    extracted: makeExtraction({
      adNumber: "LRB/202627/05",
      applicationDeadlineIso: "2026-08-30",
      ageCutoffDateIso: "2026-08-30",
    }),
    expectedDeadlineVerified: true,
    expectedIssueFields: [],
  },
  {
    id: "GB-05",
    portal: "GPSC_OJAS",
    title: "GPSC-OJAS Advt. 18/2026-27 Deputy Section Officer (DySO)",
    expectedKind: "recruitment",
    rawAdNumber: "GPSC/2026-27/18",
    expectedNormalizedAd: "18/2026-27",
    htmlDeadlineIso: "2026-07-25",
    extracted: makeExtraction({
      adNumber: "GPSC/2026-27/18",
      applicationDeadlineIso: "2026-07-25",
      ageCutoffDateIso: "2026-07-25",
    }),
    expectedDeadlineVerified: true,
    expectedIssueFields: [],
  },
  // 6-10: Update classifications (Corrigendum, Result, Admit Card, Answer Key, Syllabus)
  {
    id: "GB-06",
    portal: "GPSC",
    title: "સુધારા જાહેરાત (Corrigendum) Advt. No. 01/2026-27 Date Extension",
    expectedKind: "corrigendum",
    rawAdNumber: "GPSC/202627/1",
    expectedNormalizedAd: "1/2026-27",
    htmlDeadlineIso: "2026-08-15",
    extracted: makeExtraction({
      adNumber: "GPSC/202627/1",
      applicationDeadlineIso: "2026-08-15",
    }),
    expectedDeadlineVerified: true,
    expectedIssueFields: [],
  },
  {
    id: "GB-07",
    portal: "GSSSB",
    title: "Final Result and Merit List — Advt. GSSSB/202526/198",
    expectedKind: "result",
    rawAdNumber: "GSSSB/202526/198",
    expectedNormalizedAd: "198/2025-26",
    htmlDeadlineIso: null,
    extracted: makeExtraction({
      adNumber: "GSSSB/202526/198",
      applicationDeadlineIso: null,
      applicationStartIso: null,
      ageCutoffDateIso: null,
    }),
    expectedDeadlineVerified: false,
    expectedIssueFields: ["applicationDeadlineIso"],
  },
  {
    id: "GB-08",
    portal: "OJAS",
    title: "Call Letter / Admit Card Download for Advt. LRB/202627/05",
    expectedKind: "admit_card",
    rawAdNumber: "LRB/202627/05",
    expectedNormalizedAd: "LRB/202627/05",
    htmlDeadlineIso: null,
    extracted: makeExtraction({
      adNumber: "LRB/202627/05",
      applicationDeadlineIso: null,
      applicationStartIso: null,
      ageCutoffDateIso: null,
    }),
    expectedDeadlineVerified: false,
    expectedIssueFields: ["applicationDeadlineIso"],
  },
  {
    id: "GB-09",
    portal: "GPSSB",
    title: "Provisional Answer Key — Junior Clerk GPSSB/202526/08",
    expectedKind: "answer_key",
    rawAdNumber: "GPSSB/202526/08",
    expectedNormalizedAd: "8/2025-26",
    htmlDeadlineIso: null,
    extracted: makeExtraction({
      adNumber: "GPSSB/202526/08",
      applicationDeadlineIso: null,
      applicationStartIso: null,
      ageCutoffDateIso: null,
    }),
    expectedDeadlineVerified: false,
    expectedIssueFields: ["applicationDeadlineIso"],
  },
  {
    id: "GB-10",
    portal: "GPSC",
    title: "Official Exam Syllabus for Assistant Engineer (Civil) Class-2",
    expectedKind: "syllabus",
    rawAdNumber: "GPSC/2026-27/01",
    expectedNormalizedAd: "1/2026-27",
    htmlDeadlineIso: null,
    extracted: makeExtraction({
      adNumber: "GPSC/2026-27/01",
      applicationDeadlineIso: null,
      applicationStartIso: null,
      ageCutoffDateIso: null,
    }),
    expectedDeadlineVerified: false,
    expectedIssueFields: ["applicationDeadlineIso"],
  },
];

// Expand deterministically across all 5 portals + error/conflict cases to 50 representative notices
export const GOLDEN_BENCHMARK_DATASET: GoldenBenchmarkCase[] = (() => {
  const cases: GoldenBenchmarkCase[] = [...BASE_CASES];
  for (let i = 11; i <= 50; i++) {
    const portal = PORTALS[(i - 1) % PORTALS.length];
    const num = String(i).padStart(2, "0");
    if (i % 10 === 1) {
      // Deadline mismatch conflict case
      cases.push({
        id: `GB-${num}`,
        portal,
        title: `${portal} Recruitment Notice Advt. 2026-27/${num}`,
        expectedKind: "recruitment",
        rawAdNumber: `${portal}/2026-27/${num}`,
        expectedNormalizedAd: `${Number(num)}/2026-27`,
        htmlDeadlineIso: "2026-08-10",
        extracted: makeExtraction({
          adNumber: `${portal}/2026-27/${num}`,
          applicationDeadlineIso: "2026-08-12",
        }),
        expectedDeadlineVerified: false,
        expectedIssueFields: ["applicationDeadlineIso"],
      });
    } else if (i % 10 === 2) {
      // Invalid calendar date case (Feb 30)
      cases.push({
        id: `GB-${num}`,
        portal,
        title: `${portal} Recruitment Notice Advt. 2026-27/${num}`,
        expectedKind: "recruitment",
        rawAdNumber: `${portal}/2026-27/${num}`,
        expectedNormalizedAd: `${Number(num)}/2026-27`,
        htmlDeadlineIso: null,
        extracted: makeExtraction({
          adNumber: `${portal}/2026-27/${num}`,
          applicationDeadlineIso: "2026-02-30",
        }),
        expectedDeadlineVerified: false,
        expectedIssueFields: ["applicationDeadlineIso"],
      });
    } else if (i % 10 === 3) {
      // Missing fields preserved as null
      cases.push({
        id: `GB-${num}`,
        portal,
        title: `${portal} Recruitment Notice Advt. 2026-27/${num}`,
        expectedKind: "recruitment",
        rawAdNumber: `${portal}/2026-27/${num}`,
        expectedNormalizedAd: `${Number(num)}/2026-27`,
        htmlDeadlineIso: "2026-09-15",
        extracted: makeExtraction({
          adNumber: `${portal}/2026-27/${num}`,
          applicationDeadlineIso: "2026-09-15",
          vacanciesTotal: null,
          salaryDisplay: null,
          generalFee: null,
          qualificationSummary: null,
          pdfPageEvidence: null,
        }),
        expectedDeadlineVerified: true,
        expectedIssueFields: ["pdfPageEvidence", "qualificationSummary"],
      });
    } else if (i % 10 === 4) {
      // Age range inversion case
      cases.push({
        id: `GB-${num}`,
        portal,
        title: `${portal} Recruitment Notice Advt. 2026-27/${num}`,
        expectedKind: "recruitment",
        rawAdNumber: `${portal}/2026-27/${num}`,
        expectedNormalizedAd: `${Number(num)}/2026-27`,
        htmlDeadlineIso: "2026-07-31",
        extracted: makeExtraction({
          adNumber: `${portal}/2026-27/${num}`,
          minAge: 38,
          maxAgeGeneral: 35,
        }),
        expectedDeadlineVerified: true,
        expectedIssueFields: ["ageRange"],
      });
    } else {
      // Clean corroborated recruitment across portals
      cases.push({
        id: `GB-${num}`,
        portal,
        title: `${portal} Direct Recruitment Advt. 2026-27/${num}`,
        expectedKind: "recruitment",
        rawAdNumber: `${portal}/2026-27/${num}`,
        expectedNormalizedAd: `${Number(num)}/2026-27`,
        htmlDeadlineIso: "2026-07-31",
        extracted: makeExtraction({
          adNumber: `${portal}/2026-27/${num}`,
        }),
        expectedDeadlineVerified: true,
        expectedIssueFields: [],
      });
    }
  }
  return cases;
})();

export interface GoldenBenchmarkReport {
  sampleSize: number;
  adIdentityAccuracy: number;
  classificationAccuracy: number;
  deadlineAccuracy: number;
  missingAndConflictDetectionAccuracy: number;
  incorrectCriticalFields: number;
}

export function runGoldenAccuracyBenchmark(): GoldenBenchmarkReport {
  let adMatches = 0;
  let kindMatches = 0;
  let deadlineMatches = 0;
  let issueMatches = 0;
  let incorrectCriticalFields = 0;

  for (const c of GOLDEN_BENCHMARK_DATASET) {
    const normAd = normalizeAdNumber(c.rawAdNumber);
    if (normAd === c.expectedNormalizedAd) adMatches += 1;
    else incorrectCriticalFields += 1;

    const kind = classifyDocumentKind(c.title);
    if (kind === c.expectedKind) kindMatches += 1;
    else incorrectCriticalFields += 1;

    const validation = validateExtractedRecruitment(c.extracted, c.htmlDeadlineIso, {
      sourceDocUrl: `https://example.gov.in/${c.id}.pdf`,
      documentHash: `sha256-${c.id}`,
    });

    const deadlineEntry = validation.fieldEvidence.find(
      (f) => f.field === "applicationDeadlineIso"
    );
    const deadlineVerified = deadlineEntry?.status === "verified";
    if (deadlineVerified === c.expectedDeadlineVerified) deadlineMatches += 1;
    else incorrectCriticalFields += 1;

    const actualIssueFields = new Set(validation.issues.map((i) => i.field));
    const allExpectedFound = c.expectedIssueFields.every((f) =>
      actualIssueFields.has(f)
    );
    if (allExpectedFound) issueMatches += 1;
    else incorrectCriticalFields += 1;
  }

  const n = GOLDEN_BENCHMARK_DATASET.length;
  return {
    sampleSize: n,
    adIdentityAccuracy: adMatches / n,
    classificationAccuracy: kindMatches / n,
    deadlineAccuracy: deadlineMatches / n,
    missingAndConflictDetectionAccuracy: issueMatches / n,
    incorrectCriticalFields,
  };
}
