export const NON_RECRUITMENT_TITLE_TERMS = [
  "opt - out",
  "opt-out",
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
  const lower = title.toLowerCase();
  return NON_RECRUITMENT_TITLE_TERMS.some((term) => lower.includes(term));
}
