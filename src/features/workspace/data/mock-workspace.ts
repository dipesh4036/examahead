import type {
  ApplicationStage,
  AspirantProfile,
  ChecklistDocumentItem,
  DashboardPreferences,
  NotificationCategory,
  NotificationPreferences,
  PersonalApplication,
  WorkspaceNotification,
} from "@/features/workspace/types";

export const APPLICATION_STAGE_META: Record<
  ApplicationStage,
  { label: string; labelGu: string; tone: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  interested: { label: "Interested", labelGu: "રસ ધરાવે છે", tone: "neutral" },
  applied: { label: "Applied", labelGu: "અરજી કરેલ", tone: "info" },
  fee_paid: { label: "Fee Paid", labelGu: "ફી ભરેલ", tone: "info" },
  admit_card_available: { label: "Admit Card Ready", labelGu: "કોલ લેટર તૈયાર", tone: "success" },
  exam_upcoming: { label: "Exam Upcoming", labelGu: "આગામી પરીક્ષા", tone: "warning" },
  exam_completed: { label: "Exam Completed", labelGu: "પરીક્ષા પૂર્ણ", tone: "neutral" },
  awaiting_result: { label: "Awaiting Result", labelGu: "પરિણામની રાહ", tone: "warning" },
  doc_verification: { label: "Doc Verification", labelGu: "દસ્તાવેજ ચકાસણી", tone: "info" },
  selected: { label: "Selected", labelGu: "પસંદગી પામેલ", tone: "success" },
  not_selected: { label: "Not Selected", labelGu: "પસંદગી થઈ નથી", tone: "danger" },
  withdrawn: { label: "Withdrawn", labelGu: "પાછી ખેંચેલ", tone: "neutral" },
};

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

export const DEFAULT_APPLICATIONS: PersonalApplication[] = [
  {
    id: "app-1",
    recruitmentId: "job-2",
    recruitmentSlug: "gpsc-sti-class-3-2026",
    title: "State Tax Inspector (Class-3)",
    titleGu: "રાજ્ય વેરા નિરીક્ષક (વર્ગ-૩)",
    authorityShort: "GPSC",
    adNumber: "38/2026-27",
    stage: "exam_upcoming",
    appliedDateIso: "2026-11-18",
    notes: "OTR verified; Prelims center preference Ahmedabad.",
    history: [
      { id: "h-1", stage: "applied", dateIso: "2026-11-18", note: "Submitted on GPSC OJAS" },
      { id: "h-2", stage: "fee_paid", dateIso: "2026-11-18", note: "₹100 fee receipt saved" },
      { id: "h-3", stage: "exam_upcoming", dateIso: "2026-12-06", note: "Prelims scheduled 22 Dec" },
    ],
  },
  {
    id: "app-2",
    recruitmentId: "job-1",
    recruitmentSlug: "gsssb-junior-clerk-cce-2026",
    title: "Junior Clerk & Office Assistant (Class-3 CCE)",
    titleGu: "જુનિયર ક્લાર્ક અને ઓફિસ આસિસ્ટન્ટ (વર્ગ-૩ CCE)",
    authorityShort: "GSSSB",
    adNumber: "212/2026-27",
    stage: "interested",
    appliedDateIso: null,
    notes: "Verify CCC equivalence clause in Corrigendum before 11 Dec.",
    history: [
      { id: "h-4", stage: "interested", dateIso: "2026-12-01", note: "Added to personal tracker" },
    ],
  },
  {
    id: "app-3",
    recruitmentId: "job-4",
    recruitmentSlug: "gpssb-talati-cum-mantri-2026",
    title: "Talati-cum-Mantri (Village Panchayat Secretary)",
    titleGu: "તલાટી-કમ-મંત્રી (ગ્રામ પંચાયત સચિવ)",
    authorityShort: "GPSSB",
    adNumber: "10/2026-27",
    stage: "applied",
    appliedDateIso: "2026-12-02",
    notes: "Selected Gandhinagar & Ahmedabad district preference.",
    history: [
      { id: "h-5", stage: "applied", dateIso: "2026-12-02", note: "OJAS confirmation generated" },
    ],
  },
  {
    id: "app-4",
    recruitmentId: "job-3",
    recruitmentSlug: "gpsc-gas-class-1-2-2026",
    title: "Gujarat Administrative Service (Class 1 & Class 2)",
    titleGu: "ગુજરાત વહીવટી સેવા (વર્ગ ૧ અને વર્ગ ૨)",
    authorityShort: "GPSC",
    adNumber: "45/2026-27",
    stage: "awaiting_result",
    appliedDateIso: "2026-10-12",
    notes: "Previous cycle Mains shortlist check pending.",
    history: [
      { id: "h-6", stage: "exam_completed", dateIso: "2026-11-10", note: "Prelims appeared" },
      { id: "h-7", stage: "awaiting_result", dateIso: "2026-11-15", note: "Provisional key checked" },
    ],
  },
];

export const DEFAULT_WORKSPACE_NOTIFICATIONS: WorkspaceNotification[] = [
  {
    id: "not-1",
    category: "app_deadline",
    title: "GSSSB Junior Clerk (CCE) application closes in 2 days (11 Dec 2026)",
    titleGu: "GSSSB જુનિયર ક્લાર્ક (CCE) અરજી માટે ૨ દિવસ બાકી",
    timeAgo: "2h ago",
    unread: true,
    recruitmentSlug: "gsssb-junior-clerk-cce-2026",
  },
  {
    id: "not-2",
    category: "admit_card",
    title: "GPSC STI Prelims admit card download instructions posted",
    titleGu: "GPSC STI પ્રિલિમ્સ કોલ લેટર સૂચનાઓ જાહેર",
    timeAgo: "1d ago",
    unread: true,
    recruitmentSlug: "gpsc-sti-class-3-2026",
  },
  {
    id: "not-3",
    category: "corrigendum",
    title: "GSSSB Corrigendum: Academic computer subject accepted provisionally",
    titleGu: "GSSSB સુધારા જાહેરાત: કોમ્પ્યુટર વિષય સ્વીકૃત",
    timeAgo: "1d ago",
    unread: true,
    recruitmentSlug: "gsssb-junior-clerk-cce-2026",
  },
  {
    id: "not-4",
    category: "new_eligible",
    title: "New eligible recruitment: GPSSB Talati-cum-Mantri (3,437 posts)",
    titleGu: "નવી પાત્ર ભરતી: GPSSB તલાટી-કમ-મંત્રી (૩,૪૩૭ જગ્યાઓ)",
    timeAgo: "3d ago",
    unread: false,
    recruitmentSlug: "gpssb-talati-cum-mantri-2026",
  },
  {
    id: "not-5",
    category: "exam_postponed",
    title: "GPSC Section Officer document verification postponed",
    titleGu: "GPSC સેક્શન ઓફિસર દસ્તાવેજ ચકાસણી મુલતવી",
    timeAgo: "5d ago",
    unread: false,
    recruitmentSlug: "gpsc-sti-class-3-2026",
  },
];

export const DEFAULT_PROFILE: AspirantProfile = {
  name: "Aarav Patel",
  dob: "2002-05-14",
  gender: "male",
  category: "General",
  gujaratDomicile: true,
  qualifications: [
    {
      id: "q-1",
      level: "Bachelor's Degree",
      degree: "B.Com",
      specialization: "Accounting & Finance",
      passingYear: "2023",
    },
    {
      id: "q-2",
      level: "Higher Secondary (12th)",
      degree: "HSC Commerce",
      specialization: "GSEB",
      passingYear: "2020",
    },
  ],
  certifications: "Basic Computer Course (College Subject)",
  workExperience: "None (Fresher)",
  computerQualification: "Computer subject studied in B.Com",
  languages: "Gujarati, Hindi, English",
  preferredExams: "GPSC Class 1-2, GPSC STI, GSSSB CCE",
  preferredAuthorities: "GPSC, GSSSB, GPSSB",
  preferredJobClasses: "Class 1, Class 2, Class 3",
  preferredLocations: "Ahmedabad, Gandhinagar, Vadodara",
};

export const DEFAULT_DOCUMENTS_CHECKLIST: ChecklistDocumentItem[] = [
  {
    id: "chk-doc-1",
    category: "Educational",
    title: "SSC (10th), HSC (12th) & Graduation Mark Sheets",
    titleGu: "ધોરણ ૧૦, ૧૨ અને સ્નાતક માર્કશીટ",
    status: "ready",
    expiryDateIso: null,
    note: "Verify original convocation certificate availability.",
  },
  {
    id: "chk-doc-2",
    category: "Category",
    title: "Caste / Category Certificate (if applicable)",
    titleGu: "જાતિ / કેટેગરી પ્રમાણપત્ર (લાગુ પડતું હોય તો)",
    status: "missing",
    expiryDateIso: null,
    note: "Not required for General (Unreserved) category.",
  },
  {
    id: "chk-doc-3",
    category: "EWS",
    title: "Economically Weaker Section (EWS) Eligibility Certificate",
    titleGu: "EWS પાત્રતા પ્રમાણપત્ર",
    status: "missing",
    expiryDateIso: null,
    note: "Validity depends on issuing authority rules; check financial year.",
  },
  {
    id: "chk-doc-4",
    category: "Non-Creamy Layer",
    title: "Non-Creamy Layer (NCL) Certificate",
    titleGu: "નોન-ક્રિમી લેયર (NCL) પ્રમાણપત્ર",
    status: "needs_renewal",
    expiryDateIso: "2027-03-31",
    note: "Verify validity period against specific advertisement cut-off date.",
  },
  {
    id: "chk-doc-5",
    category: "Recruitment-Specific",
    title: "CCC / Computer Proficiency Proof",
    titleGu: "CCC / કોમ્પ્યુટર લાયકાત પુરાવો",
    status: "ready",
    expiryDateIso: null,
    note: "College mark sheet showing Computer subject.",
  },
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  appDeadlines: true,
  feeDeadlines: true,
  admitCards: true,
  results: true,
  corrigenda: true,
  examSchedules: true,
};

export const DEFAULT_DASHBOARD_PREFS: DashboardPreferences = {
  defaultJobView: "list",
  showHeritageMotif: true,
  compactTables: false,
};
