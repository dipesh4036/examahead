export type PdfDocumentCategory =
  | "RECRUITMENT_ADVERTISEMENT"
  | "QUESTION_PAPER"
  | "ANSWER_KEY"
  | "INTERVIEW_OR_EXAM_NOTICE"
  | "IRRELEVANT_OR_INSTRUCTION";

export interface PdfClassificationResult {
  category: PdfDocumentCategory;
  isRecruitmentAdvertisement: boolean;
  reason: string;
}

/**
 * Separates genuine recruitment advertisements from question papers,
 * answer keys, interview/DV notices, and generic instructions.
 */
export function classifyPdfDocument(input: {
  title?: string | null;
  url?: string | null;
  text?: string | null;
}): PdfClassificationResult {
  const combined = [input.title ?? "", input.url ?? "", (input.text ?? "").slice(0, 2500)]
    .join(" ")
    .toLowerCase();

  if (
    /\bset-[a-d]\s*qp\b|question\s*paper|\bqp_\d+|\bપ્રશ્નપત્ર\b/i.test(combined)
  ) {
    return {
      category: "QUESTION_PAPER",
      isRecruitmentAdvertisement: false,
      reason: "Matched question paper markers",
    };
  }

  if (
    /\bfinal\s*(?:answer\s*)?key\b|\bprovisional\s*(?:answer\s*)?key\b|\banswer\s*key\b|આન્સર\s*કી|\bfak-\d/i.test(
      combined
    )
  ) {
    return {
      category: "ANSWER_KEY",
      isRecruitmentAdvertisement: false,
      reason: "Matched answer key markers",
    };
  }

  if (
    /\bhow\s*to\s*apply\b|\bpayment\s*instructions?\b|sbiepay|common\s*general\s*instructions|duplicate\s*marksheet|લહિયા\s*અંગે|ઠરાવ|tharav/i.test(
      combined
    )
  ) {
    return {
      category: "IRRELEVANT_OR_INSTRUCTION",
      isRecruitmentAdvertisement: false,
      reason: "Matched generic instructions, marksheet, or resolution markers",
    };
  }

  if (
    /\binterview\s*programme\b|\bdetailed\s*interview\b|\bcall\s*letter\b|\bopt\s*[–-]\s*out\b|પરત\s*ખેંચવા|પ્રમાણપત્ર\s*ચકાસણી|પુન:\s*અંતિમ\s*તક|hall\s*ticket|હૉલટિકિટ|date\s*extend|સમયગાળો\s*લંબાવવા|practical\s*\(skill\)\s*test|mains\s*examination/i.test(
      combined
    )
  ) {
    return {
      category: "INTERVIEW_OR_EXAM_NOTICE",
      isRecruitmentAdvertisement: false,
      reason: "Matched interview, call letter, DV, opt-out, or schedule notice",
    };
  }

  if (
    /\brecruitment\b|\badvertisement\b|\bvacanc(?:y|ies)\b|\bpay\s*scale\b|\bqualification\b|ભરતી|જાહેરાત|જગ્યાઓ|લાયકાત|પગાર/i.test(
      combined
    )
  ) {
    return {
      category: "RECRUITMENT_ADVERTISEMENT",
      isRecruitmentAdvertisement: true,
      reason: "Matched recruitment advertisement markers",
    };
  }

  return {
    category: "INTERVIEW_OR_EXAM_NOTICE",
    isRecruitmentAdvertisement: false,
    reason: "No recruitment advertisement markers detected",
  };
}
