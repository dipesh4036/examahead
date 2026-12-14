import type { NotificationCategory } from "@/features/workspace/types";

export const NOTIFICATION_CATEGORY_META: Record<
  NotificationCategory,
  { label: string; labelGu: string }
> = {
  new_eligible: { label: "New Eligible Recruitment", labelGu: "નવી પાત્ર ભરતી" },
  app_deadline: { label: "Application Deadline", labelGu: "અરજી અંતિમ તારીખ" },
  fee_deadline: { label: "Fee Payment Deadline", labelGu: "ફી અંતિમ તારીખ" },
  exam_schedule: { label: "Exam Schedule", labelGu: "પરીક્ષા કાર્યક્રમ" },
  admit_card: { label: "Admit Card", labelGu: "કોલ લેટર" },
  result: { label: "Result", labelGu: "પરિણામ" },
  corrigendum: { label: "Corrigendum", labelGu: "સુધારા જાહેરાત" },
  exam_postponed: { label: "Exam Postponement", labelGu: "પરીક્ષા મુલતવી" },
  doc_verification: { label: "Document Verification", labelGu: "દસ્તાવેજ ચકાસણી" },
};
