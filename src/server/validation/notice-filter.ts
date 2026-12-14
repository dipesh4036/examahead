export const NON_RECRUITMENT_TITLE_TERMS = [
  "opt - out",
  "opt – out",
  "opt — out",
  "opt-out",
  "opt–out",
  "final key",
  "answer key",
  "provisional key",
  "corrigendum",
  "ineligibility list",
  "waiting list",
  "selection list",
  "call letter",
  "admit card",
  "exam schedule",
  "document upload",
  "document verification",
  "પરીક્ષાની",
  "પરિણામ",
  "સુધારા",
] as const;

export function isNonRecruitmentNoticeTitle(title: string): boolean {
  const normalized = title
    .toLowerCase()
    .replace(/[\u2012\u2013\u2014\u2015]/g, "-")
    .replace(/\s+/g, " ");
  return NON_RECRUITMENT_TITLE_TERMS.some((term) => {
    const normTerm = term.replace(/[\u2012\u2013\u2014\u2015]/g, "-");
    return normalized.includes(normTerm);
  });
}
