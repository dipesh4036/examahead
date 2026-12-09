import type {
  RecruitmentUpdate,
  UpdateCategorySlug,
} from "@/features/updates/types";

export const UPDATE_CATEGORIES: {
  slug: UpdateCategorySlug;
  label: string;
  labelGu: string;
}[] = [
  { slug: "new-recruitment", label: "New Recruitment", labelGu: "નવી ભરતી" },
  { slug: "admit-cards", label: "Admit Cards", labelGu: "કોલ લેટર" },
  { slug: "results", label: "Results", labelGu: "પરિણામ" },
  { slug: "answer-keys", label: "Answer Keys", labelGu: "આન્સર કી" },
  { slug: "corrigendum", label: "Corrigendum", labelGu: "સુધારા જાહેરાત" },
  { slug: "exam-schedule", label: "Exam Schedule", labelGu: "પરીક્ષા કાર્યક્રમ" },
  {
    slug: "document-verification",
    label: "Document Verification",
    labelGu: "દસ્તાવેજ ચકાસણી",
  },
];

export const MOCK_UPDATES_FULL: RecruitmentUpdate[] = [
  {
    id: "upd-1",
    slug: "gsssb-junior-clerk-cce-corrigendum-2026",
    category: "corrigendum",
    typeLabel: "Corrigendum",
    typeLabelGu: "સુધારા જાહેરાત",
    title: "Application deadline & CCC equivalence clarification for Junior Clerk (CCE)",
    titleGu: "જુનિયર ક્લાર્ક (CCE) અરજી તારીખ અને CCC સમકક્ષતા અંગે સુધારા જાહેરાત",
    shortDescription:
      "GSSSB clarified acceptable computer proficiency certificates and confirmed final submission cutoff at 23:59 IST on 11 Dec 2026.",
    shortDescriptionGu:
      "GSSSB એ માન્ય કોમ્પ્યુટર પ્રમાણપત્રો અને 11 ડિસેમ્બર અંતિમ તારીખ અંગે સ્પષ્ટતા કરી છે.",
    fullDetails:
      "Through Corrigendum Notice 212/2026-27, the board confirmed that candidates holding Computer as an academic subject in 10th, 12th, or Graduation are eligible to apply without a separate CCC certificate at the time of application, subject to verification during document scrutiny.",
    fullDetailsGu:
      "સુધારા જાહેરાત 212/2026-27 મુજબ, ધોરણ ૧૦, ૧૨ અથવા સ્નાતકમાં કોમ્પ્યુટર વિષય ધરાવતા ઉમેદવારો અરજી કરી શકે છે.",
    authorityShort: "GSSSB",
    authorityFull: "Gujarat Subordinate Service Selection Board",
    adNumber: "212/2026-27",
    recruitmentId: "job-1",
    recruitmentSlug: "gsssb-junior-clerk-cce-2026",
    recruitmentTitle: "Junior Clerk & Office Assistant (Class-3 CCE)",
    publishedIso: "2026-12-08T17:40:00+05:30",
    publishedLabel: "08 Dec 2026 · 17:40 IST",
    officialPdfUrl: "https://gsssb.gujarat.gov.in",
    sourceUrl: "https://gsssb.gujarat.gov.in",
    pdfPageRef: "Corrigendum Page 1",
    verificationStatus: "verified",
    corrigendumChanges: [
      {
        field: "Computer proficiency proof at application",
        fieldGu: "અરજી સમયે કોમ્પ્યુટર લાયકાત",
        oldValue: "Separate CCC certificate mandatory at form stage",
        newValue: "Academic computer subject in 10th/12th/Degree accepted provisionally",
      },
      {
        field: "Fee payment deadline",
        fieldGu: "ફી ભરવાની અંતિમ તારીખ",
        oldValue: "12 Dec 2026 · 23:59 IST",
        newValue: "14 Dec 2026 · 23:59 IST",
      },
    ],
  },
  {
    id: "upd-2",
    slug: "gpsc-sti-prelims-admit-card-notice-2026",
    category: "admit-cards",
    typeLabel: "Admit Card",
    typeLabelGu: "કોલ લેટર",
    title: "Prelims call letter download instructions published for State Tax Inspector",
    titleGu: "રાજ્ય વેરા નિરીક્ષક (STI) પ્રિલિમ્સ કોલ લેટર ડાઉનલોડ સૂચનાઓ જાહેર",
    shortDescription:
      "Candidates appearing on 22 Dec 2026 can download call letters from OJAS using confirmation number and date of birth.",
    shortDescriptionGu:
      "22 ડિસેમ્બરની પરીક્ષા માટે ઉમેદવારો OJAS પરથી કોલ લેટર ડાઉનલોડ કરી શકશે.",
    fullDetails:
      "GPSC has issued center allocation and admit card download instructions for Advertisement 38/2026-27. Candidates must carry a printed call letter along with one original government photo ID to the examination center 45 minutes prior to 11:00 IST.",
    fullDetailsGu:
      "જાહેરાત 38/2026-27 માટે ઉમેદવારોએ પ્રિન્ટેડ કોલ લેટર અને મૂળ ફોટો ઓળખપત્ર સાથે પરીક્ષા કેન્દ્ર પર હાજર રહેવું.",
    authorityShort: "GPSC",
    authorityFull: "Gujarat Public Service Commission",
    adNumber: "38/2026-27",
    recruitmentId: "job-2",
    recruitmentSlug: "gpsc-sti-class-3-2026",
    recruitmentTitle: "State Tax Inspector (Class-3)",
    publishedIso: "2026-12-07T19:15:00+05:30",
    publishedLabel: "07 Dec 2026 · 19:15 IST",
    officialPdfUrl: "https://gpsc.gujarat.gov.in",
    sourceUrl: "https://gpsc.gujarat.gov.in",
    pdfPageRef: "Notice Page 1–2",
    verificationStatus: "verified",
  },
  {
    id: "upd-3",
    slug: "police-lrd-constable-new-recruitment-2026",
    category: "new-recruitment",
    typeLabel: "New Recruitment",
    typeLabelGu: "નવી ભરતી",
    title: "4,200 Police Constable (LRD) posts notified; applications open 15 Dec",
    titleGu: "૪,૨૦૦ પોલીસ કોન્સ્ટેબલ (LRD) જગ્યાઓની જાહેરાત; 15 ડિસેમ્બરથી અરજી",
    shortDescription:
      "Gujarat Police Recruitment Board published notification GPRB/202627/1 for Armed, Unarmed, and SRPF Constable cadres.",
    shortDescriptionGu:
      "ગુજરાત પોલીસ ભરતી બોર્ડે ૪,૨૦૦ જગ્યાઓ માટે સત્તાવાર જાહેરાત પ્રસિદ્ધ કરી છે.",
    fullDetails:
      "The notification outlines physical measurement standards (PST), running efficiency tests (PET), and the 200-mark written exam structure. Online applications on OJAS will open on 15 Dec 2026 at 13:00 IST.",
    fullDetailsGu:
      "જાહેરાતમાં શારીરિક કસોટી અને ૨૦૦ ગુણની લેખિત પરીક્ષાની સંપૂર્ણ વિગતો આપવામાં આવી છે.",
    authorityShort: "GPRB",
    authorityFull: "Gujarat Police Recruitment Board",
    adNumber: "GPRB/202627/1",
    recruitmentId: "job-7",
    recruitmentSlug: "police-lrd-constable-2026",
    recruitmentTitle: "Lokrakshak Dal (LRD) Police Constable (Class-3)",
    publishedIso: "2026-12-06T15:00:00+05:30",
    publishedLabel: "06 Dec 2026 · 15:00 IST",
    officialPdfUrl: "https://ojas.gujarat.gov.in",
    sourceUrl: "https://lrdgujarat2021.in",
    pdfPageRef: "Pages 1–20",
    verificationStatus: "verified",
  },
  {
    id: "upd-4",
    slug: "gpssb-provisional-answer-key-2026",
    category: "answer-keys",
    typeLabel: "Answer Key",
    typeLabelGu: "આન્સર કી",
    title: "Provisional Answer Key & OMR objection window open for Class-3 series",
    titleGu: "વર્ગ-૩ પરીક્ષાની પ્રોવિઝનલ આન્સર કી અને વાંધા અરજી વિન્ડો જાહેર",
    shortDescription:
      "Candidates may submit question-paper objections with supporting textbook citations within 7 days of publication.",
    shortDescriptionGu:
      "ઉમેદવારો ૭ દિવસમાં આધારભૂત પુરાવા સાથે ઓનલાઇન વાંધા રજૂ કરી શકશે.",
    fullDetails:
      "GPSSB released provisional keys for Question Paper Series A, B, C, and D. Objections must be submitted online with ₹100 per question challenge fee (refundable if the objection is upheld).",
    fullDetailsGu:
      "પ્રશ્નપત્ર શ્રેણી A, B, C અને D ની પ્રોવિઝનલ આન્સર કી જાહેર કરવામાં આવી છે.",
    authorityShort: "GPSSB",
    authorityFull: "Gujarat Panchayat Service Selection Board",
    adNumber: "10/2026-27",
    recruitmentId: "job-4",
    recruitmentSlug: "gpssb-talati-cum-mantri-2026",
    recruitmentTitle: "Talati-cum-Mantri (Village Panchayat Secretary)",
    publishedIso: "2026-12-06T16:00:00+05:30",
    publishedLabel: "06 Dec 2026 · 16:00 IST",
    officialPdfUrl: "https://gpssb.gujarat.gov.in",
    sourceUrl: "https://gpssb.gujarat.gov.in",
    pdfPageRef: "Answer Key PDF · Pages 1–4",
    verificationStatus: "verified",
  },
  {
    id: "upd-5",
    slug: "gpsc-mains-shortlist-result-2026",
    category: "results",
    typeLabel: "Result",
    typeLabelGu: "પરિણામ",
    title: "Mains shortlist & cut-off marks published for Class 1-2 Civil Services",
    titleGu: "વર્ગ ૧-૨ મુલ્કી સેવા મુખ્ય પરીક્ષા માટે લાયક ઉમેદવારોની યાદી અને કટ-ઓફ જાહેર",
    shortDescription:
      "Category-wise qualifying cut-off marks and roll numbers shortlisted for the Main Written Examination.",
    shortDescriptionGu:
      "મુખ્ય લેખિત પરીક્ષા માટે કેટેગરી મુજબ કટ-ઓફ અને રોલ નંબર યાદી જાહેર.",
    fullDetails:
      "GPSC published the list of candidates provisionally qualified for the Mains stage. Shortlisted candidates must submit the Mains application form within the notified window.",
    fullDetailsGu:
      "મુખ્ય પરીક્ષા માટે લાયક ઠરેલા ઉમેદવારોએ નિયત સમયમર્યાદામાં મુખ્ય પરીક્ષાનું ફોર્મ ભરવું.",
    authorityShort: "GPSC",
    authorityFull: "Gujarat Public Service Commission",
    adNumber: "45/2026-27",
    recruitmentId: "job-3",
    recruitmentSlug: "gpsc-gas-class-1-2-2026",
    recruitmentTitle: "Gujarat Administrative Service (Class 1 & Class 2)",
    publishedIso: "2026-12-04T18:30:00+05:30",
    publishedLabel: "04 Dec 2026 · 18:30 IST",
    officialPdfUrl: "https://gpsc.gujarat.gov.in",
    sourceUrl: "https://gpsc.gujarat.gov.in",
    pdfPageRef: "Result List · Pages 1–12",
    verificationStatus: "verified",
  },
  {
    id: "upd-6",
    slug: "ghc-assistant-tentative-exam-schedule-2026",
    category: "exam-schedule",
    typeLabel: "Exam Schedule",
    typeLabelGu: "પરીક્ષા કાર્યક્રમ",
    title: "Tentative schedule for High Court Assistant Elimination Test (11 Jan 2027)",
    titleGu: "હાઇકોર્ટ આસિસ્ટન્ટ એલિમિનેશન ટેસ્ટનો સંભવિત કાર્યક્રમ (11 જાન્યુઆરી 2027)",
    shortDescription:
      "High Court of Gujarat indicated 11 Jan 2027 as the tentative date for Stage-1 Elimination Test.",
    shortDescriptionGu:
      "ગુજરાત હાઇકોર્ટે 11 જાન્યુઆરી 2027 ની સંભવિત પરીક્ષા તારીખ દર્શાવી છે.",
    fullDetails:
      "The notice provides a tentative examination date of 11 Jan 2027 (10:30 IST) for Advertisement RC/1434/2026. Final confirmation and center details will accompany the call letter release.",
    fullDetailsGu:
      "અંતિમ તારીખ અને પરીક્ષા કેન્દ્રની વિગતો કોલ લેટર સાથે જાહેર કરવામાં આવશે.",
    authorityShort: "GHC",
    authorityFull: "High Court of Gujarat",
    adNumber: "RC/1434/2026",
    recruitmentId: "job-5",
    recruitmentSlug: "ghc-assistant-2026",
    recruitmentTitle: "Assistant (Class-3 · Computer Skill & Typing)",
    publishedIso: "2026-12-03T12:15:00+05:30",
    publishedLabel: "03 Dec 2026 · 12:15 IST",
    officialPdfUrl: "https://hc-ojas.gujarat.gov.in",
    sourceUrl: "https://hc-ojas.gujarat.gov.in",
    pdfPageRef: "Schedule Notice Page 1",
    verificationStatus: "extracted",
  },
  {
    id: "upd-7",
    slug: "gpsc-document-verification-postponed-2026",
    category: "document-verification",
    typeLabel: "Document Verification",
    typeLabelGu: "દસ્તાવેજ ચકાસણી",
    title: "Document verification schedule postponed; revised dates to follow",
    titleGu: "દસ્તાવેજ ચકાસણી કાર્યક્રમ મુલતવી; નવી તારીખો હવે પછી જાહેર થશે",
    shortDescription:
      "Original 06 Jan 2027 verification slot has been deferred due to administrative rescheduling.",
    shortDescriptionGu:
      "વહીવટી કારણોસર 06 જાન્યુઆરીનો દસ્તાવેજ ચકાસણી કાર્યક્રમ મુલતવી રાખવામાં આવ્યો છે.",
    fullDetails:
      "Candidates shortlisted for document verification under GPSC must await the revised roll-number-wise schedule on the official portal.",
    fullDetailsGu:
      "લાયક ઉમેદવારોએ નવી તારીખો માટે સત્તાવાર વેબસાઇટ પર નજર રાખવી.",
    authorityShort: "GPSC",
    authorityFull: "Gujarat Public Service Commission",
    adNumber: "38/2026-27",
    recruitmentId: "job-2",
    recruitmentSlug: "gpsc-sti-class-3-2026",
    recruitmentTitle: "State Tax Inspector (Class-3)",
    publishedIso: "2026-12-02T17:00:00+05:30",
    publishedLabel: "02 Dec 2026 · 17:00 IST",
    officialPdfUrl: "https://gpsc.gujarat.gov.in",
    sourceUrl: "https://gpsc.gujarat.gov.in",
    pdfPageRef: "DV Notice Page 1",
    verificationStatus: "verified",
  },
];
