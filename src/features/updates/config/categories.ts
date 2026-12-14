import type { UpdateCategorySlug } from "@/features/updates/types";

export interface UpdateCategoryMeta {
  slug: UpdateCategorySlug;
  label: string;
  labelGu: string;
}

export const UPDATE_CATEGORIES: UpdateCategoryMeta[] = [
  { slug: "new-recruitment", label: "New Recruitment", labelGu: "નવી ભરતી" },
  { slug: "admit-cards", label: "Admit Cards", labelGu: "કોલ લેટર" },
  { slug: "results", label: "Results", labelGu: "પરિણામ" },
  { slug: "answer-keys", label: "Answer Keys", labelGu: "આન્સર કી" },
  { slug: "corrigendum", label: "Corrigendum", labelGu: "સુધારો" },
  { slug: "exam-schedule", label: "Exam Schedule", labelGu: "પરીક્ષા કાર્યક્રમ" },
  {
    slug: "document-verification",
    label: "Doc Verification",
    labelGu: "ડોક્યુમેન્ટ ચકાસણી",
  },
];

export const UPDATE_CATEGORY_SLUGS = new Set<UpdateCategorySlug>(
  UPDATE_CATEGORIES.map((c) => c.slug),
);
