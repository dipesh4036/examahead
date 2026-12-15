import type { ApplicationStage } from "@/features/workspace/types";

export const APPLICATION_STAGE_META: Record<
  ApplicationStage,
  {
    label: string;
    labelGu: string;
    tone: "neutral" | "info" | "success" | "warning" | "danger";
  }
> = {
  interested: { label: "Interested", labelGu: "રસ ધરાવે છે", tone: "neutral" },
  applied: { label: "Applied", labelGu: "અરજી કરેલ", tone: "info" },
  fee_paid: { label: "Fee Paid", labelGu: "ફી ભરેલ", tone: "info" },
  admit_card_available: {
    label: "Admit Card Ready",
    labelGu: "કોલ લેટર તૈયાર",
    tone: "success",
  },
  exam_upcoming: {
    label: "Exam Upcoming",
    labelGu: "આગામી પરીક્ષા",
    tone: "warning",
  },
  exam_completed: {
    label: "Exam Completed",
    labelGu: "પરીક્ષા પૂર્ણ",
    tone: "neutral",
  },
  awaiting_result: {
    label: "Awaiting Result",
    labelGu: "પરિણામની રાહ",
    tone: "warning",
  },
  doc_verification: {
    label: "Doc Verification",
    labelGu: "દસ્તાવેજ ચકાસણી",
    tone: "info",
  },
  selected: { label: "Selected", labelGu: "પસંદગી પામેલ", tone: "success" },
  not_selected: {
    label: "Not Selected",
    labelGu: "પસંદગી થઈ નથી",
    tone: "danger",
  },
  withdrawn: { label: "Withdrawn", labelGu: "પાછી ખેંચેલ", tone: "neutral" },
};
