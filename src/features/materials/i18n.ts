import type {
  MaterialCategoryDto,
  MaterialLanguageDto,
  MaterialScanVerdictDto,
  MaterialStatusDto,
} from "@/features/materials/types";
import type { MATERIAL_REPORT_REASONS } from "@/features/materials/schema";

export type MaterialReportReasonDto = (typeof MATERIAL_REPORT_REASONS)[number];

export interface MaterialExamOption {
  id: string;
  title: string;
  stages: Array<{ id: string; name: string }>;
}

export const CATEGORY_LABELS: Record<
  MaterialCategoryDto,
  { en: string; gu: string }
> = {
  NOTES: { en: "Notes", gu: "નોટ્સ" },
  SYLLABUS_GUIDE: { en: "Syllabus Guide", gu: "અભ્યાસક્રમ માર્ગદર્શિકા" },
  SOLVED_PAPER: { en: "Solved Paper", gu: "ઉકેલાયેલ પેપર" },
  FORMULA_SHEET: { en: "Formula Sheet", gu: "ફોર્મ્યુલા શીટ" },
  CURRENT_AFFAIRS: { en: "Current Affairs", gu: "વર્તમાન પ્રવાહો" },
  OTHER: { en: "Other", gu: "અન્ય" },
};

export const LANGUAGE_LABELS: Record<
  MaterialLanguageDto,
  { en: string; gu: string }
> = {
  EN: { en: "English", gu: "અંગ્રેજી" },
  GU: { en: "Gujarati", gu: "ગુજરાતી" },
  BILINGUAL: { en: "Bilingual", gu: "દ્વિભાષી" },
};

export const STATUS_LABELS: Record<
  MaterialStatusDto,
  { en: string; gu: string }
> = {
  RESERVED: { en: "Reserved", gu: "આરક્ષિત" },
  QUARANTINED: { en: "Quarantined", gu: "ક્વોરેન્ટાઇન" },
  PENDING_REVIEW: { en: "Pending Review", gu: "સમીક્ષા બાકી" },
  APPROVED: { en: "Approved", gu: "મંજૂર" },
  REJECTED: { en: "Rejected", gu: "નામંજૂર" },
  HIDDEN: { en: "Hidden", gu: "છુપાવેલ" },
  EXPIRED: { en: "Expired", gu: "સમાપ્ત" },
  DELETE_PENDING: { en: "Delete Queued", gu: "ડિલીટ કતારમાં" },
  PURGED: { en: "Permanently Removed", gu: "કાયમી દૂર કરેલ" },
};

export const SCAN_VERDICT_LABELS: Record<
  MaterialScanVerdictDto,
  { en: string; gu: string }
> = {
  NOT_SCANNED: { en: "Scan Pending", gu: "સ્કેન બાકી" },
  CLEAN: { en: "Scan Clean", gu: "સ્કેન સુરક્ષિત" },
  INFECTED: { en: "Blocked (Infected)", gu: "અવરોધિત" },
  SCAN_FAILED: { en: "Scan Failed", gu: "સ્કેન નિષ્ફળ" },
};

export const REPORT_REASON_LABELS: Record<
  MaterialReportReasonDto,
  { en: string; gu: string }
> = {
  COPYRIGHT: { en: "Copyright violation", gu: "કૉપિરાઇટ ઉલ્લંઘન" },
  PERSONAL_PII: {
    en: "Personal or private information",
    gu: "અંગત અથવા ખાનગી માહિતી",
  },
  LEAKED_PAPER: {
    en: "Leaked or prohibited exam paper",
    gu: "લીક થયેલ અથવા પ્રતિબંધિત પેપર",
  },
  SPAM: { en: "Spam or irrelevant file", gu: "સ્પામ અથવા બિનજરૂરી ફાઇલ" },
  MISLEADING: { en: "Misleading title or exam", gu: "ભ્રામક શીર્ષક અથવા પરીક્ષા" },
  OTHER: { en: "Other policy concern", gu: "અન્ય નીતિ સમસ્યા" },
};

export const MODERATION_REASON_LABELS: Record<string, { en: string; gu: string }> = {
  COPYRIGHT: { en: "Removed due to copyright claim", gu: "કૉપિરાઇટ કારણસર દૂર કરેલ" },
  PERSONAL_PII: {
    en: "Contains personal or identifying information",
    gu: "અંગત માહિતી હોવાથી નામંજૂર",
  },
  LEAKED_PAPER: { en: "Prohibited exam content", gu: "પ્રતિબંધિત પરીક્ષા સામગ્રી" },
  LOW_QUALITY: { en: "Unreadable or incomplete PDF", gu: "અસ્પષ્ટ અથવા અધૂરી PDF" },
  POLICY_VIOLATION: { en: "Policy violation", gu: "નીતિ ઉલ્લંઘન" },
};

export function formatMaterialBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatIstDateTime(iso: string, locale: "en" | "gu"): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "gu" ? "gu-IN" : "en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt);
}

export function mapMaterialApiError(
  code: string | undefined,
  locale: "en" | "gu"
): string {
  const gu = locale === "gu";
  switch (code) {
    case "FEATURE_DISABLED":
      return gu
        ? "અભ્યાસ સામગ્રી સુવિધા હાલમાં બંધ છે."
        : "Study materials feature is currently disabled.";
    case "RATE_LIMITED":
    case "DAILY_LIMIT_REACHED":
      return gu
        ? "દૈનિક મર્યાદા પૂર્ણ થઈ છે. કૃપા કરીને થોડા સમય પછી પ્રયાસ કરો."
        : "Rate or daily attempt limit reached. Please try again later.";
    case "USER_STORAGE_QUOTA_EXCEEDED":
      return gu
        ? "તમારી 50 MiB અપલોડ મર્યાદા પૂર્ણ થઈ છે."
        : "Your 50 MiB active upload quota is full.";
    case "GLOBAL_STORAGE_QUOTA_EXCEEDED":
      return gu
        ? "પ્લેટફોર્મ સ્ટોરેજ મર્યાદા હાલમાં પૂર્ણ છે."
        : "Platform storage budget is currently full.";
    case "EGRESS_QUOTA_EXCEEDED":
      return gu
        ? "આજની ડાઉનલોડ બેન્ડવિડ્થ મર્યાદા પૂર્ણ થઈ છે. કૃપા કરીને કાલે પ્રયાસ કરો."
        : "Daily download bandwidth budget reached. Please try again tomorrow.";
    case "EXAM_STAGE_ALREADY_COMPLETED":
      return gu
        ? "આ પરીક્ષા તબક્કો પૂર્ણ થઈ ચૂક્યો હોવાથી નવી સામગ્રી અપલોડ થઈ શકતી નથી."
        : "This exam stage is already completed and no longer accepts uploads.";
    case "RESERVATION_EXPIRED":
    case "RESERVATION_NOT_ACTIVE":
      return gu
        ? "અપલોડ સત્ર સમાપ્ત થયું છે. કૃપા કરીને ફરીથી શરૂ કરો."
        : "Upload reservation expired. Please start a fresh upload attempt.";
    case "IDEMPOTENCY_CONFLICT":
      return gu
        ? "ફાઇલની વિગતો બદલાઈ છે. કૃપા કરીને નવો પ્રયાસ શરૂ કરો."
        : "Upload details changed for this attempt. Please start a new attempt.";
    case "INVALID_PDF":
    case "BYTE_LENGTH_MISMATCH":
      return gu
        ? "માન્ય PDF ફાઇલ જરૂરી છે (64 B થી 10 MiB)."
        : "A valid PDF file (64 B to 10 MiB) matching the selected size is required.";
    case "EXPIRED":
    case "NOT_FOUND":
      return gu
        ? "આ સામગ્રી હવે ઉપલબ્ધ નથી અથવા સમાપ્ત થઈ ગઈ છે."
        : "This material is no longer available or has expired.";
    case "SCAN_NOT_CLEAN":
      return gu
        ? "સુરક્ષા સ્કેન પૂર્ણ અને CLEAN ન થાય ત્યાં સુધી મંજૂરી આપી શકાતી નથી."
        : "Approval is blocked until a trusted CLEAN scan verdict is recorded.";
    case "REASON_REQUIRED":
      return gu
        ? "નામંજૂર અથવા છુપાવવા માટે કારણ પસંદ કરવું જરૂરી છે."
        : "A reason code is required when rejecting or hiding material.";
    case "CONFLICT":
    case "CONCURRENT_MODIFICATION":
      return gu
        ? "આ રેકોર્ડ અન્ય ક્રિયા દ્વારા બદલાયો છે. કૃપા કરીને રિફ્રેશ કરો."
        : "This record changed concurrently. Refreshing latest state.";
    default:
      return gu
        ? "વિનંતી પૂર્ણ થઈ શકી નથી. કૃપા કરીને ફરી પ્રયાસ કરો."
        : "Request could not be completed. Please try again.";
  }
}
