import { normalizeGujaratiText } from "@/server/sources/http-client";
import type { ExtractedPdfPage } from "@/server/extraction/pdf-reader";

export interface FieldEvidenceRecord {
  field: string;
  value: string | number;
  pageNumber: number | null;
  supportingText: string;
  method: "pdf_text" | "pdf_ocr" | "html_text";
  confidence: "high" | "medium";
}

export interface DeterministicExtractedFields {
  vacanciesTotal: number | null;
  vacancyGeneral: number | null;
  vacancyEws: number | null;
  vacancySebc: number | null;
  vacancySc: number | null;
  vacancySt: number | null;
  qualificationSummary: string | null;
  minAge: number | null;
  maxAgeGeneral: number | null;
  ageRelaxationNote: string | null;
  salaryDisplay: string | null;
  monthlyNumericMin: number | null;
  fixedPayPeriod: string | null;
  regularPayScale: string | null;
  generalFee: string | null;
  reservedFee: string | null;
  applicationStartIso: string | null;
  applicationDeadlineIso: string | null;
  feeDeadlineIso: string | null;
  examDateIso: string | null;
  selectionStages: string[];
  syllabusTopics: string[];
  postCountDetected: number;
  fieldEvidence: FieldEvidenceRecord[];
}

const MONTH_MAP: Record<string, string> = {
  jan: "01", january: "01",
  feb: "02", february: "02",
  mar: "03", march: "03",
  apr: "04", april: "04",
  may: "05",
  jun: "06", june: "06",
  jul: "07", july: "07",
  aug: "08", august: "08",
  sep: "09", sept: "09", september: "09",
  oct: "10", october: "10",
  nov: "11", november: "11",
  dec: "12", december: "12",
};

export function parseDateToIso(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = normalizeGujaratiText(raw).trim();

  const isoMatch = text.match(/\b(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) return isoMatch[0];

  const dmyMatch = text.match(/\b(0?[1-9]|[12]\d|3[01])[\/.\-](0?[1-9]|1[0-2])[\/.\-](20\d{2})\b/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, "0")}-${dmyMatch[1].padStart(2, "0")}`;
  }

  const namedMatch = text.match(
    /\b(0?[1-9]|[12]\d|3[01])[\s,-]+([A-Za-z]+)[\s,-]+(20\d{2})\b/
  );
  if (namedMatch) {
    const mm = MONTH_MAP[namedMatch[2].toLowerCase()];
    if (mm) return `${namedMatch[3]}-${mm}-${namedMatch[1].padStart(2, "0")}`;
  }
  return null;
}

function matchIntWithSnippet(
  text: string,
  patterns: RegExp[]
): { value: number; snippet: string } | null {
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) {
      const n = Number.parseInt(m[1].replace(/,/g, ""), 10);
      if (Number.isFinite(n) && n > 0 && n <= 100_000) {
        return { value: n, snippet: m[0].trim().slice(0, 160) };
      }
    }
  }
  return null;
}

function matchDateNearWithSnippet(
  text: string,
  labels: RegExp[]
): { value: string; snippet: string } | null {
  for (const label of labels) {
    const m = text.match(label);
    if (m?.[1]) {
      const iso = parseDateToIso(m[1]);
      if (iso) return { value: iso, snippet: m[0].trim().slice(0, 160) };
    }
  }
  return null;
}

/**
 * Deterministic Gujarati & English extractor with page-level evidence tracking.
 * Supports single-post and multi-post tables, Gujarati numerals, and board formats.
 */
export function extractDeterministicRecruitmentFields(
  rawText: string,
  pages?: ExtractedPdfPage[]
): DeterministicExtractedFields {
  const text = normalizeGujaratiText(rawText);
  const evidence: FieldEvidenceRecord[] = [];

  const locatePage = (
    snippet: string
  ): { pageNumber: number | null; method: "pdf_text" | "pdf_ocr" | "html_text" } => {
    if (!pages || pages.length === 0) {
      return { pageNumber: null, method: "html_text" };
    }
    const needle = normalizeGujaratiText(snippet).slice(0, 32).toLowerCase();
    for (const p of pages) {
      if (normalizeGujaratiText(p.text).toLowerCase().includes(needle)) {
        return { pageNumber: p.pageNumber, method: p.method };
      }
    }
    return { pageNumber: pages[0].pageNumber, method: pages[0].method };
  };

  const pushEvidence = (
    field: string,
    value: string | number,
    snippet: string,
    confidence: "high" | "medium" = "high"
  ) => {
    const loc = locatePage(snippet);
    evidence.push({
      field,
      value,
      pageNumber: loc.pageNumber,
      supportingText: snippet.slice(0, 160),
      method: loc.method,
      confidence,
    });
  };

  // Multi-post detection (supports Advt. No. with or without colon, Post Name, and Gujarati headers)
  const postMatches =
    text.match(
      /(?:advt\.?\s*no\.?\s*[:\-–]?\s*[A-Z0-9\/-]+|post\s*name\s*[:\-–]|ક્રમાંક\s*[:\-–]|જગ્યાનું\s*નામ\s*[:\-–])/gi
    ) ?? [];
  const postCountDetected = Math.max(1, Math.min(25, postMatches.length));

  const vacTotalMatch = matchIntWithSnippet(text, [
    /(?:total\s+(?:vacancies|posts)|total\s+no\.?\s+of\s+posts|vacancies|posts)\s*[:\-–]?\s*(\d{1,5}(?:,\d{3})*)/i,
    /(\d{1,5}(?:,\d{3})*)\s+(?:vacancies|posts)\b/i,
    /(?:કુલ\s*જગ્યા(?:ઓ)?|કુલ\s*ખાલી\s*જગ્યા(?:ઓ)?|જગ્યાઓ)\s*[:\-–]?\s*(\d{1,5}(?:,\d{3})*)/,
  ]);
  const vacanciesTotal = vacTotalMatch?.value ?? null;
  if (vacTotalMatch) pushEvidence("vacanciesTotal", vacTotalMatch.value, vacTotalMatch.snippet);

  const vacancyGeneral =
    matchIntWithSnippet(text, [
      /(?:general|unreserved|ur)\s*[:\-–]?\s*(\d{1,5})/i,
      /(?:બિનઅનામત|સામાન્ય)\s*[:\-–]?\s*(\d{1,5})/,
    ])?.value ?? null;
  const vacancyEws =
    matchIntWithSnippet(text, [
      /\bews\b\s*[:\-–]?\s*(\d{1,5})/i,
      /(?:આર્થિક\s*રીતે\s*નબળા\s*વર્ગ)\s*[:\-–]?\s*(\d{1,5})/,
    ])?.value ?? null;
  const vacancySebc =
    matchIntWithSnippet(text, [
      /(?:sebc|obc)\s*[:\-–]?\s*(\d{1,5})/i,
      /(?:સા\.?શૈ\.?પ\.?વ\.?|સામાજિક\s*અને\s*શૈક્ષણિક\s*પછાત)\s*[:\-–]?\s*(\d{1,5})/,
    ])?.value ?? null;
  const vacancySc =
    matchIntWithSnippet(text, [
      /\bsc\b\s*[:\-–]?\s*(\d{1,5})/i,
      /(?:અનુસૂચિત\s*જાતિ)\s*[:\-–]?\s*(\d{1,5})/,
    ])?.value ?? null;
  const vacancySt =
    matchIntWithSnippet(text, [
      /\bst\b\s*[:\-–]?\s*(\d{1,5})/i,
      /(?:અનુસૂચિત\s*જનજાતિ)\s*[:\-–]?\s*(\d{1,5})/,
    ])?.value ?? null;

  // Qualification
  let qualificationSummary: string | null = null;
  const qualPatterns: Array<[RegExp, string]> = [
    [/\b(?:B\.?E\.?|B\.?Tech|Bachelor\s+of\s+Engineering)\b/i, "B.E. / B.Tech (Engineering Degree)"],
    [/\b(?:M\.?B\.?B\.?S\.?|B\.?A\.?M\.?S\.?|B\.?H\.?M\.?S\.?)\b/i, "Medical Degree (MBBS / BAMS / BHMS)"],
    [/\b(?:Post\s*Graduate|Master(?:'s)?\s*Degree|M\.?Sc\.?|M\.?A\.?|M\.?Com\.?)\b/i, "Postgraduate Degree"],
    [/\b(?:Bachelor(?:'s)?\s*Degree|Graduate|Any\s*Graduate)\b|સ્નાતક/i, "Bachelor's Degree (Graduate)"],
    [/\b(?:Diploma\s+in\s+Engineering|Polytechnic\s+Diploma)\b|ડિપ્લોમા/i, "Diploma"],
    [/\b(?:12th\s*Pass|HSC|Higher\s*Secondary)\b|ધોરણ\s*૧?૨\s*પાસ/i, "12th Pass (HSC)"],
    [/\b(?:10th\s*Pass|SSC|Matriculation)\b|ધોરણ\s*૧૦\s*પાસ/i, "10th Pass (SSC)"],
  ];
  for (const [re, label] of qualPatterns) {
    const m = text.match(re);
    if (m) {
      qualificationSummary = label;
      pushEvidence("qualificationSummary", label, m[0]);
      break;
    }
  }

  // Age limits
  let minAge: number | null = null;
  let maxAgeGeneral: number | null = null;
  const ageRangeMatch = text.match(
    /(?:age\s*limit|વય\s*મર્યાદા)\s*[:\-–]?\s*(\d{2})\s*(?:to|થી|[-–])\s*(\d{2})\s*(?:years|વર્ષ)?/i
  );
  if (ageRangeMatch) {
    const a1 = Number.parseInt(ageRangeMatch[1], 10);
    const a2 = Number.parseInt(ageRangeMatch[2], 10);
    if (a1 >= 18 && a2 <= 60 && a1 <= a2) {
      minAge = a1;
      maxAgeGeneral = a2;
      pushEvidence("ageLimits", `${a1}-${a2}`, ageRangeMatch[0]);
    }
  } else {
    const minM = matchIntWithSnippet(text, [
      /(?:minimum\s*age|min\s*age|લઘુતમ\s*વય)\s*[:\-–]?\s*(\d{2})/i,
    ]);
    const maxM = matchIntWithSnippet(text, [
      /(?:maximum\s*age|max\s*age|not\s+exceed(?:ing)?|મહત્તમ\s*વય)\s*[:\-–]?\s*(\d{2})/i,
    ]);
    minAge = minM?.value ?? null;
    maxAgeGeneral = maxM?.value ?? null;
    if (minM || maxM) {
      pushEvidence(
        "ageLimits",
        `${minAge ?? "?"}-${maxAgeGeneral ?? "?"}`,
        (minM ?? maxM)!.snippet
      );
    }
  }

  let ageRelaxationNote: string | null = null;
  if (/age\s*relaxation|વય\s*મર્યાદામાં\s*છૂટછાટ/i.test(text)) {
    const relaxMatch = text.match(
      /((?:age\s*relaxation|વય\s*મર્યાદામાં\s*છૂટછાટ)[^.\n]{0,120})/i
    );
    ageRelaxationNote = relaxMatch ? relaxMatch[1].trim() : "Applicable as per Gujarat Govt rules";
  }

  // Salary / Pay scale
  let salaryDisplay: string | null = null;
  let monthlyNumericMin: number | null = null;
  let fixedPayPeriod: string | null = null;
  let regularPayScale: string | null = null;

  const fixedMatch = text.match(
    /(?:fixed\s*pay|ફિક્સ\s*પગાર)[^.\n₹0-9]{0,20}(?:Rs\.?|₹|રૂ\.?)?\s*(\d{2,3}(?:,\d{3})*)/i
  );
  if (fixedMatch?.[1]) {
    monthlyNumericMin = Number.parseInt(fixedMatch[1].replace(/,/g, ""), 10);
    salaryDisplay = `₹${monthlyNumericMin.toLocaleString("en-IN")} / month (Fixed Pay)`;
    if (/5\s*years|૫\s*વર્ષ/i.test(text)) fixedPayPeriod = "5 years";
    pushEvidence("salary", salaryDisplay, fixedMatch[0]);
  }

  const payScaleMatch = text.match(
    /(?:pay\s*scale|pay\s*matrix|level[-\s]*\d+|પગાર\s*ધોરણ)\s*[:\-–]?\s*([^\n.;]{4,70})/i
  );
  if (payScaleMatch?.[1]) {
    regularPayScale = payScaleMatch[1].trim();
    if (!salaryDisplay) {
      salaryDisplay = regularPayScale;
      pushEvidence("salary", salaryDisplay, payScaleMatch[0]);
    }
  }

  // Fees
  let generalFee: string | null = null;
  let reservedFee: string | null = null;
  const genFeeMatch = text.match(
    /(?:general(?:\s*category)?|unreserved|બિનઅનામત)\s*(?:fee|ફી)?\s*[:\-–]?\s*(?:Rs\.?|₹|રૂ\.?)\s*(\d{2,4})/i
  );
  if (genFeeMatch?.[1]) {
    generalFee = `₹${genFeeMatch[1]}`;
    pushEvidence("fees", generalFee, genFeeMatch[0]);
  }
  const resFeeMatch = text.match(
    /(?:reserved|sc\/st\/sebc|અનામત)\s*(?:fee|ફી)?\s*[:\-–]?\s*(?:Rs\.?|₹|રૂ\.?)\s*(\d{2,4})/i
  );
  if (resFeeMatch?.[1]) {
    reservedFee = `₹${resFeeMatch[1]}`;
  } else if (/reserved[^\n.]{0,40}(?:exempt|nil|no\s*fee|ફી\s*નથી)/i.test(text)) {
    reservedFee = "Exempted (Nil)";
  }

  // Dates
  const startM = matchDateNearWithSnippet(text, [
    /(?:application\s*start|opening\s*date|start\s*date|અરજી\s*શરૂ\s*તારીખ)\s*[:\-–]?\s*([^\n.;]{6,35})/i,
  ]);
  const closeM = matchDateNearWithSnippet(text, [
    /(?:last\s*date\s*(?:to\s*apply|for\s*application)?|closing\s*date|application\s*deadline|અંતિમ\s*તારીખ)\s*[:\-–]?\s*([^\n.;]{6,35})/i,
  ]);
  const feeM = matchDateNearWithSnippet(text, [
    /(?:fee\s*(?:last\s*date|deadline)|ફી\s*ભરવાની\s*અંતિમ\s*તારીખ)\s*[:\-–]?\s*([^\n.;]{6,35})/i,
  ]);
  const examM = matchDateNearWithSnippet(text, [
    /(?:exam(?:ination)?\s*date|પરીક્ષાની?\s*તારીખ)\s*[:\-–]?\s*([^\n.;]{6,35})/i,
  ]);

  if (startM) pushEvidence("applicationStart", startM.value, startM.snippet);
  if (closeM) pushEvidence("applicationDeadline", closeM.value, closeM.snippet);
  if (feeM) pushEvidence("feeDeadline", feeM.value, feeM.snippet);
  if (examM) pushEvidence("examDate", examM.value, examM.snippet);

  const stages: string[] = [];
  if (/\bprelim(?:inary|s)?\b|પ્રાથમિક\s*કસોટી/i.test(text)) stages.push("Preliminary Exam");
  if (/\bmains?\b|મુખ્ય\s*લેખિત\s*પરીક્ષા/i.test(text)) stages.push("Main Exam");
  if (/\bwritten\s*(?:exam|test)\b|લેખિત\s*પરીક્ષા/i.test(text) && !stages.includes("Main Exam")) {
    stages.push("Written Exam");
  }
  if (/\bcpt\b|computer\s*proficiency|કોમ્પ્યુટર\s*કસોટી/i.test(text)) {
    stages.push("Computer Proficiency Test");
  }
  if (/\bphysical\s*(?:test|pet|pst)\b|શારીરિક\s*કસોટી/i.test(text)) {
    stages.push("Physical Test");
  }
  if (/\binterview\b|રૂબરૂ\s*મુલાકાત/i.test(text)) stages.push("Interview");
  if (/\bdocument\s*verification\b|દસ્તાવેજ\s*ચકાસણી/i.test(text)) {
    stages.push("Document Verification");
  }

  const syllabusTopics: string[] = [];
  const sylMatch = text.match(/(?:syllabus|અભ્યાસક્રમ)\s*[:\-–]\s*([^\n]{5,180})/i);
  if (sylMatch?.[1]) {
    for (const part of sylMatch[1].split(/[,;•]/)) {
      const cleaned = part.trim();
      if (cleaned.length >= 3) syllabusTopics.push(cleaned);
    }
  }

  return {
    vacanciesTotal,
    vacancyGeneral,
    vacancyEws,
    vacancySebc,
    vacancySc,
    vacancySt,
    qualificationSummary,
    minAge,
    maxAgeGeneral,
    ageRelaxationNote,
    salaryDisplay,
    monthlyNumericMin,
    fixedPayPeriod,
    regularPayScale,
    generalFee,
    reservedFee,
    applicationStartIso: startM?.value ?? null,
    applicationDeadlineIso: closeM?.value ?? null,
    feeDeadlineIso: feeM?.value ?? null,
    examDateIso: examM?.value ?? null,
    selectionStages: Array.from(new Set(stages)),
    syllabusTopics: Array.from(new Set(syllabusTopics)),
    postCountDetected,
    fieldEvidence: evidence,
  };
}
