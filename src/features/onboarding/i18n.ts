export type OnboardingLocale = "en" | "gu";

type LocaleCopy = {
  pageTitle: string;
  pageDescription: string;
  optionalNote: string;
  noSensitiveNote: string;
  skip: string;
  saveContinue: string;
  saving: string;
  languageLabel: string;
  whyWeAsk: string;
  sections: {
    profile: string;
    education: string;
    preferences: string;
    consent: string;
  };
  fields: {
    dateOfBirth: { label: string; help: string };
    qualification: { label: string; help: string };
    degree: { label: string; help: string };
    specialization: { label: string; help: string };
    reservation: { label: string; help: string };
    boards: { label: string; help: string };
  };
  ageLabel: string;
  ageInvalid: string;
  ageUnder18: string;
  consentLabel: string;
  consentHelp: string;
  consentRequired: string;
  successSaved: string;
  errorGeneric: string;
  editTitle: string;
  editDescription: string;
  notAsked: string;
};

export const ONBOARDING_COPY: Record<OnboardingLocale, LocaleCopy> = {
  en: {
    pageTitle: "Optional profile setup",
    pageDescription:
      "Share only what helps us show age-limit guidance and relevant Gujarat government exam updates.",
    optionalNote: "All fields are optional — you can skip and continue.",
    noSensitiveNote:
      "We never ask for Aadhaar, phone numbers, or document uploads.",
    skip: "Skip for now",
    saveContinue: "Save and continue",
    saving: "Saving...",
    languageLabel: "Preferred language",
    whyWeAsk: "Why we ask",
    sections: {
      profile: "Personal details",
      education: "Education",
      preferences: "Preferences",
      consent: "Privacy consent",
    },
    fields: {
      dateOfBirth: {
        label: "Date of birth",
        help: "Used only to show age limits and age-relaxation guidance. Never used as identity proof.",
      },
      qualification: {
        label: "Educational qualification",
        help: "Helps match basic eligibility like 10th/12th/Graduate for exam alerts.",
      },
      degree: {
        label: "Degree or certificate",
        help: "Optional detail to improve relevance of recruitment suggestions.",
      },
      specialization: {
        label: "Specialization / subject",
        help: "Optional. Helps narrow technical or subject-specific vacancies.",
      },
      reservation: {
        label: "Reservation category",
        help: "Used only for local eligibility guidance (age/fee relaxation). You can leave this blank.",
      },
      boards: {
        label: "Preferred recruitment boards",
        help: "Choose boards you follow so we can prioritize relevant updates.",
      },
    },
    ageLabel: "Age",
    ageInvalid: "Enter a valid date of birth.",
    ageUnder18:
      "Users under 18 require verifiable parental consent under the DPDP Act, 2023. Please ask a parent/guardian to continue.",
    consentLabel:
      "I agree to ExamAhead processing the optional details I provide for eligibility guidance and personalized alerts, as described in the Privacy Policy.",
    consentHelp:
      "Required to save any profile details. You can withdraw consent later from Profile settings.",
    consentRequired: "Please accept the privacy notice to continue.",
    successSaved: "Profile preferences saved.",
    errorGeneric: "Could not save your details. Please try again.",
    editTitle: "Update profile preferences",
    editDescription:
      "Review or change optional details used for eligibility guidance and alerts.",
    notAsked: "Not asked: Aadhaar, phone number, documents, or identity uploads.",
  },
  gu: {
    pageTitle: "વૈકલ્પિક પ્રોફાઇલ સેટઅપ",
    pageDescription:
      "ઉંમર મર્યાદા માર્ગદર્શન અને સંબંધિત ગુજરાત સરકારી પરીક્ષા અપડેટ્સ બતાવવા માટે માત્ર જરૂરી માહિતી શેર કરો.",
    optionalNote: "બધા ફીલ્ડ વૈકલ્પિક છે — તમે છોડી દઈને આગળ વધી શકો છો.",
    noSensitiveNote:
      "અમે ક્યારેય આધાર, ફોન નંબર અથવા દસ્તાવેજ અપલોડ માંગતા નથી.",
    skip: "હમણાં છોડો",
    saveContinue: "સાચવો અને આગળ વધો",
    saving: "સાચવી રહ્યું છે...",
    languageLabel: "પસંદગીની ભાષા",
    whyWeAsk: "અમે કેમ પૂછીએ છીએ",
    sections: {
      profile: "વ્યક્તિગત વિગતો",
      education: "શિક્ષણ",
      preferences: "પસંદગીઓ",
      consent: "ગોપનીયતા સંમતિ",
    },
    fields: {
      dateOfBirth: {
        label: "જન્મ તારીખ",
        help: "માત્ર ઉંમર મર્યાદા અને ઉંમર રાહત માર્ગદર્શન માટે. ઓળખ પુરાવા તરીકે ઉપયોગ નથી.",
      },
      qualification: {
        label: "શૈક્ષણિક લાયકાત",
        help: "10મું/12મું/ગ્રેજ્યુએટ જેવી મૂળ લાયકાત મુજબ એલર્ટ મેચ કરવામાં મદદ કરે છે.",
      },
      degree: {
        label: "ડિગ્રી અથવા પ્રમાણપત્ર",
        help: "ભરતી સૂચનો વધુ સંબંધિત બનાવવા માટે વૈકલ્પિક વિગત.",
      },
      specialization: {
        label: "વિશેષતા / વિષય",
        help: "વૈકલ્પિક. ટેકનિકલ અથવા વિષય આધારિત જગ્યાઓ সংকુચિત કરવામાં મદદ કરે છે.",
      },
      reservation: {
        label: "આરક્ષણ શ્રેણી",
        help: "માત્ર સ્થાનિક લાયકાત માર્ગદર્શન (ઉંમર/ફી રાહત) માટે. તમે ખાલી રાખી શકો છો.",
      },
      boards: {
        label: "પસંદગીના ભરતી બોર્ડ",
        help: "તમને લાગતા બોર્ડ પસંદ કરો જેથી સંબંધિત અપડેટ્સને પ્રાથમિકતા મળે.",
      },
    },
    ageLabel: "ઉંમર",
    ageInvalid: "માન્ય જન્મ તારીખ દાખલ કરો.",
    ageUnder18:
      "DPDP અધિનિયમ, 2023 હેઠળ 18 વર્ષથી ઓછી ઉંમરના વપરાશકર્તાઓ માટે ચકાસી શકાય તેવી માતાપિતા/વાલીની સંમતિ જરૂરી છે.",
    consentLabel:
      "ગોપનીયતા નીતિમાં જણાવ્યા મુજબ લાયકાત માર્ગદર્શન અને વ્યક્તિગત એલર્ટ માટે હું આપેલી વૈકલ્પિક વિગતોની પ્રક્રિયા માટે સંમત છું.",
    consentHelp:
      "કોઈપણ પ્રોફાઇલ વિગતો સાચવવા માટે જરૂરી. તમે પછીથી પ્રોફાઇલ સેટિંગ્સમાંથી સંમતિ પાછી ખેંચી શકો છો.",
    consentRequired: "આગળ વધવા માટે કૃપા કરીને ગોપનીયતા સૂચના સ્વીકારો.",
    successSaved: "પ્રોફાઇલ પસંદગીઓ સાચવાઈ.",
    errorGeneric: "વિગતો સાચવી શકાઈ નથી. કૃપા કરીને ફરી પ્રયાસ કરો.",
    editTitle: "પ્રોફાઇલ પસંદગીઓ અપડેટ કરો",
    editDescription:
      "લાયકાત માર્ગદર્શન અને એલર્ટ માટે વપરાતી વૈકલ્પિક વિગતો તપાસો અથવા બદલો.",
    notAsked: "નથી પૂછાતું: આધાર, ફોન નંબર, દસ્તાવેજો અથવા ઓળખ અપલોડ.",
  },
};

export const BOARD_OPTIONS = [
  { code: "GSSSB", en: "GSSSB", gu: "GSSSB" },
  { code: "GPSSB", en: "GPSSB", gu: "GPSSB" },
  { code: "GHC", en: "Gujarat High Court", gu: "ગુજરાત ઉચ્ચ ન્યાયાલય" },
  { code: "GPRB", en: "GPRB (Police)", gu: "GPRB (પોલીસ)" },
  { code: "GPSC", en: "GPSC", gu: "GPSC" },
] as const;

// Values match the deterministic eligibility engine's QualificationLevel keys
// ("10th", "12th", "graduate", "postgraduate"); other levels remain unranked and
// yield Needs Verification rather than an invented qualification rank.
export const QUALIFICATION_OPTIONS = [
  { value: "", en: "Select (optional)", gu: "પસંદ કરો (વૈકલ્પિક)" },
  { value: "10th", en: "10th (SSC)", gu: "10મું (SSC)" },
  { value: "12th", en: "12th (HSC)", gu: "12મું (HSC)" },
  { value: "iti", en: "ITI / Trade", gu: "ITI / ટ્રેડ" },
  { value: "diploma", en: "Diploma", gu: "ડિપ્લોમા" },
  { value: "graduate", en: "Graduate", gu: "ગ્રેજ્યુએટ" },
  { value: "postgraduate", en: "Post Graduate", gu: "પોસ્ટ ગ્રેજ્યુએટ" },
  { value: "other", en: "Other", gu: "અન્ય" },
] as const;

export const RESERVATION_OPTIONS = [
  { value: "", en: "Prefer not to say (optional)", gu: "કહેવા માંગતા નથી (વૈકલ્પિક)" },
  { value: "General", en: "General", gu: "જનરલ" },
  { value: "EWS", en: "EWS", gu: "EWS" },
  { value: "SEBC", en: "SEBC / OBC", gu: "SEBC / OBC" },
  { value: "SC", en: "SC", gu: "SC" },
  { value: "ST", en: "ST", gu: "ST" },
] as const;
