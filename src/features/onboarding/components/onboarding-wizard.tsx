"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Languages,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ExamAheadLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUiPreferences } from "@/features/dashboard/context/ui-preferences-context";
import { onboardingSchema } from "@/features/onboarding/schema";

interface OnboardingDraft {
  fullName: string;
  dateOfBirth: string;
  gender: "male" | "female" | "other" | "prefer_not_to_say" | "";
  reservationCategory: "General" | "EWS" | "SEBC" | "SC" | "ST" | "";
  gujaratDomicile: boolean | null;
  educations: {
    level: string;
    degree: string;
    specialization: string;
    passingYear: string;
  }[];
  workExperiences: {
    role: string;
    organization: string;
    years: number | null;
    isCurrent: boolean;
  }[];
  computerQualification: string;
  languages: string;
  certifications: { name: string; issuer: string; year: string }[];
  preferredAuthorities: string[];
  examCategories: string[];
  jobClasses: string[];
  preferredLocations: string[];
  privacyConsent: boolean;
}

const STEPS = [
  { en: "Personal", gu: "વ્યક્તિગત" },
  { en: "Education", gu: "શિક્ષણ" },
  { en: "Experience", gu: "અનુભવ" },
  { en: "Preferences", gu: "પસંદગી" },
  { en: "Review", gu: "સમીક્ષા" },
] as const;

const AUTHORITIES = ["GPSC", "GSSSB", "GPSSB", "GHC", "GPRB"];
const JOB_CLASSES = ["Class 1", "Class 2", "Class 3", "Class 4"];
const LOCATIONS = ["Ahmedabad", "Gandhinagar", "Vadodara", "Surat", "Rajkot"];

const COPY = {
  en: {
    heading: "Complete your aspirant profile",
    subtitle:
      "Used only for informational eligibility matching. Unknown optional fields can be left blank and updated later.",
    privacyRailTitle: "Why we ask for this",
    privacyRailBody:
      "Official recruitments check age, category, domicile, and education. ExamAhead never asks for Aadhaar, PAN, bank details, or document scans.",
    fullName: "Full name",
    dob: "Date of birth",
    dobHint: "Optional. Used for age cut-off calculation.",
    gender: "Gender (optional)",
    category: "Reservation category",
    categoryPlaceholder: "Select category",
    domicile: "Gujarat domicile status",
    domicileYes: "Gujarat domicile resident",
    domicileNo: "Non-Gujarat resident",
    qualLevel: "Qualification level",
    degree: "Degree / Certificate",
    degreePlaceholder: "e.g. B.Com, B.E. Civil, HSC",
    specialization: "Specialization (optional)",
    specializationPlaceholder: "e.g. Accounting, Civil Engineering",
    passingYear: "Passing year (optional)",
    addQual: "Add another qualification",
    compQual: "Computer qualification (optional)",
    compPlaceholder: "e.g. CCC / Computer subject in Graduation",
    compHint: "Leave blank if not completed yet.",
    languages: "Language proficiency (optional)",
    languagesPlaceholder: "e.g. Gujarati, English, Hindi",
    workExp: "Work experience (optional)",
    addExp: "Add experience",
    role: "Role",
    org: "Organization",
    years: "Years",
    prefAuth: "Preferred recruiting authorities (optional)",
    prefClass: "Preferred job classes (optional)",
    prefLoc: "Preferred locations (optional)",
    edit: "Edit",
    consent:
      "I understand ExamAhead is an independent platform and eligibility checks are informational only.",
    back: "Back",
    next: "Next",
    save: "Complete Onboarding",
    saving: "Saving...",
    errName: "Please enter your full name (at least 2 characters).",
    errDob: "Enter a valid date of birth (YYYY-MM-DD).",
    errCategory: "Please select your reservation category.",
    errDomicile: "Please confirm your Gujarat domicile status.",
    errDegree: "Please enter your primary degree or qualification.",
    errYear: "Passing year must be 4 digits (e.g. 2023).",
    errConsent: "Please accept the informational notice to complete onboarding.",
    errNetwork: "Network error while saving profile. Your draft is preserved.",
    errSave: "Unable to save onboarding profile. Please try again.",
  },
  gu: {
    heading: "તમારી ઉમેદવાર પ્રોફાઇલ પૂર્ણ કરો",
    subtitle:
      "ફક્ત માહિતીપ્રદ પાત્રતા ચકાસણી માટે ઉપયોગી. વૈકલ્પિક વિગતો ખાલી રાખી શકાય છે અને પછી અપડેટ કરી શકાય છે.",
    privacyRailTitle: "આ માહિતી શા માટે લેવામાં આવે છે",
    privacyRailBody:
      "સત્તાવાર ભરતીઓમાં ઉંમર, કેટેગરી, ડોમિસાઇલ અને શિક્ષણ તપાસવામાં આવે છે. ExamAhead ક્યારેય આધાર, PAN, બેંક વિગતો કે સ્કેન માંગતું નથી.",
    fullName: "પૂરું નામ",
    dob: "જન્મ તારીખ",
    dobHint: "વૈકલ્પિક. વય મર્યાદા ગણતરી માટે ઉપયોગી.",
    gender: "જાતિ (વૈકલ્પિક)",
    category: "અનામત કેટેગરી",
    categoryPlaceholder: "કેટેગરી પસંદ કરો",
    domicile: "ગુજરાત ડોમિસાઇલ સ્થિતિ",
    domicileYes: "ગુજરાતના કાયમી નિવાસી",
    domicileNo: "ગુજરાત બહારના નિવાસી",
    qualLevel: "શૈક્ષણિક સ્તર",
    degree: "ડિગ્રી / પ્રમાણપત્ર",
    degreePlaceholder: "દા.ત. B.Com, B.E. Civil, HSC",
    specialization: "વિશેષતા (વૈકલ્પિક)",
    specializationPlaceholder: "દા.ત. Accounting, Civil Engineering",
    passingYear: "પાસ કર્યાનું વર્ષ (વૈકલ્પિક)",
    addQual: "અન્ય લાયકાત ઉમેરો",
    compQual: "કમ્પ્યુટર લાયકાત (વૈકલ્પિક)",
    compPlaceholder: "દા.ત. CCC / ગ્રેજ્યુએશનમાં કમ્પ્યુટર વિષય",
    compHint: "જો પૂર્ણ ન હોય તો ખાલી રાખો.",
    languages: "ભાષાનું જ્ઞાન (વૈકલ્પિક)",
    languagesPlaceholder: "દા.ત. ગુજરાતી, અંગ્રેજી, હિન્દી",
    workExp: "કાર્ય અનુભવ (વૈકલ્પિક)",
    addExp: "અનુભવ ઉમેરો",
    role: "હોદ્દો",
    org: "સંસ્થા",
    years: "વર્ષ",
    prefAuth: "પસંદગીના ભરતી બોર્ડ (વૈકલ્પિક)",
    prefClass: "પસંદગીના વર્ગ (વૈકલ્પિક)",
    prefLoc: "પસંદગીના સ્થળો (વૈકલ્પિક)",
    edit: "ફેરફાર",
    consent:
      "હું સમજું છું કે ExamAhead સ્વતંત્ર પ્લેટફોર્મ છે અને પાત્રતા તપાસ ફક્ત માહિતી માટે છે.",
    back: "પાછળ",
    next: "આગળ",
    save: "ઓનબોર્ડિંગ પૂર્ણ કરો",
    saving: "સાચવી રહ્યું છે...",
    errName: "કૃપા કરીને તમારું પૂરું નામ દાખલ કરો (ઓછામાં ઓછા ૨ અક્ષર).",
    errDob: "માન્ય જન્મ તારીખ દાખલ કરો (YYYY-MM-DD).",
    errCategory: "કૃપા કરીને તમારી અનામત કેટેગરી પસંદ કરો.",
    errDomicile: "કૃપા કરીને ગુજરાત ડોમિસાઇલ સ્થિતિ પસંદ કરો.",
    errDegree: "કૃપા કરીને તમારી મુખ્ય ડિગ્રી અથવા લાયકાત દાખલ કરો.",
    errYear: "પાસ કર્યાનું વર્ષ ૪ અંકનું હોવું જોઈએ (દા.ત. 2023).",
    errConsent: "ઓનબોર્ડિંગ પૂર્ણ કરવા માટે કૃપા કરીને સંમતિ આપો.",
    errNetwork: "નેટવર્ક સમસ્યા આવી છે. તમારો ડ્રાફ્ટ સુરક્ષિત છે.",
    errSave: "પ્રોફાઇલ સાચવી શકાયો નથી. કૃપા કરીને ફરી પ્રયાસ કરો.",
  },
} as const;

export function OnboardingWizard({
  initialName,
  initialEmail,
}: {
  initialName: string;
  initialEmail: string | null;
}) {
  const router = useRouter();
  const { locale, toggleLocale } = useUiPreferences();
  const t = COPY[locale];

  const [step, setStep] = React.useState(0);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [invalidFieldId, setInvalidFieldId] = React.useState<string | null>(null);

  const [draft, setDraft] = React.useState<OnboardingDraft>(() => ({
    fullName: initialName,
    dateOfBirth: "",
    gender: "",
    reservationCategory: "",
    gujaratDomicile: null,
    educations: [
      {
        level: "Bachelor's Degree",
        degree: "",
        specialization: "",
        passingYear: "",
      },
    ],
    workExperiences: [],
    computerQualification: "",
    languages: "",
    certifications: [],
    preferredAuthorities: [],
    examCategories: [],
    jobClasses: [],
    preferredLocations: [],
    privacyConsent: false,
  }));

  const focusField = (id: string) => {
    setInvalidFieldId(id);
    requestAnimationFrame(() => {
      document.getElementById(id)?.focus();
    });
  };

  const toggleArrayValue = (
    key: "preferredAuthorities" | "jobClasses" | "preferredLocations",
    value: string
  ) => {
    setDraft((prev) => {
      const list = prev[key];
      return {
        ...prev,
        [key]: list.includes(value)
          ? list.filter((i) => i !== value)
          : [...list, value],
      };
    });
  };

  const canContinue = (): boolean => {
    setErrorMsg(null);
    setInvalidFieldId(null);

    if (step === 0) {
      if (draft.fullName.trim().length < 2) {
        setErrorMsg(t.errName);
        focusField("ob-name");
        return false;
      }
      if (
        draft.dateOfBirth.trim() &&
        !/^\d{4}-\d{2}-\d{2}$/.test(draft.dateOfBirth.trim())
      ) {
        setErrorMsg(t.errDob);
        focusField("ob-dob");
        return false;
      }
      if (!draft.reservationCategory) {
        setErrorMsg(t.errCategory);
        focusField("ob-category");
        return false;
      }
      if (draft.gujaratDomicile === null) {
        setErrorMsg(t.errDomicile);
        focusField("ob-domicile-yes");
        return false;
      }
    }

    if (step === 1) {
      if (!draft.educations[0] || draft.educations[0].degree.trim().length === 0) {
        setErrorMsg(t.errDegree);
        focusField("ob-deg-0");
        return false;
      }
      const badYearIdx = draft.educations.findIndex(
        (ed) => ed.passingYear.trim() && !/^\d{4}$/.test(ed.passingYear.trim())
      );
      if (badYearIdx !== -1) {
        setErrorMsg(t.errYear);
        focusField(`ob-yr-${badYearIdx}`);
        return false;
      }
    }

    return true;
  };

  const handleNext = () => {
    if (!canContinue()) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setErrorMsg(null);
    setInvalidFieldId(null);

    if (!draft.privacyConsent) {
      setErrorMsg(t.errConsent);
      focusField("ob-consent");
      return;
    }

    const sanitizedPayload = {
      ...draft,
      reservationCategory: draft.reservationCategory || "General",
      gujaratDomicile: Boolean(draft.gujaratDomicile),
      workExperiences: draft.workExperiences.filter((w) => w.role.trim().length > 0),
    };

    const parsed = onboardingSchema.safeParse(sanitizedPayload);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? t.errSave);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(data.error ?? t.errSave);
        setSubmitting(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMsg(t.errNetwork);
      setSubmitting(false);
    }
  };

  return (
    <div
      lang={locale}
      className="flex min-h-dvh flex-col bg-background bg-architectural-grid p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:p-8"
    >
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 pb-5">
        <ExamAheadLogo />
        <div className="flex items-center gap-2">
          {initialEmail ? (
            <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
              {initialEmail}
            </span>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 sm:min-h-9"
            onClick={toggleLocale}
            aria-label={
              locale === "en"
                ? "ગુજરાતી — Switch language to Gujarati"
                : "English — Switch language to English"
            }
          >
            <Languages className="size-4" aria-hidden="true" />
            <span>{locale === "en" ? "ગુજરાતી" : "English"}</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-12">
        {/* Desktop Progress Rail */}
        <aside className="hidden flex-col justify-between gap-6 rounded-xl border border-border bg-card p-6 lg:col-span-4 lg:flex">
          <div className="flex flex-col gap-5">
            <div>
              <Badge variant="brass" className="mb-2">
                Step <span className="font-mono tabular-nums">{step + 1}</span> /{" "}
                <span className="font-mono tabular-nums">{STEPS.length}</span>
              </Badge>
              <h2 className="font-serif text-xl font-normal text-foreground">
                {t.heading}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t.subtitle}
              </p>
            </div>

            <ol aria-label="Onboarding steps" className="flex flex-col gap-2">
              {STEPS.map((s, idx) => {
                const done = idx < step;
                const current = idx === step;
                return (
                  <li
                    key={s.en}
                    aria-current={current ? "step" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors",
                      current
                        ? "border-primary bg-accent/40 font-semibold text-foreground"
                        : done
                          ? "border-border-subtle bg-background text-foreground"
                          : "border-transparent text-muted-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-xs tabular-nums",
                        current
                          ? "bg-primary text-primary-foreground"
                          : done
                            ? "bg-success text-success-foreground"
                            : "bg-muted text-muted-foreground"
                      )}
                    >
                      {done ? <Check className="size-3.5" aria-hidden="true" /> : idx + 1}
                    </span>
                    <span>{locale === "gu" ? s.gu : s.en}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="rounded-md border border-dashed border-border bg-background p-3.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <span>{t.privacyRailTitle}</span>
            </div>
            <p className="mt-1 leading-relaxed text-muted-foreground">
              {t.privacyRailBody}
            </p>
          </div>
        </aside>

        {/* Form Card */}
        <section className="flex flex-col gap-6 rounded-xl border border-border bg-card p-5 md:p-8 lg:col-span-8">
          <div className="flex flex-col gap-2 border-b border-border-subtle pb-4">
            <div className="flex items-center justify-between gap-2 lg:hidden">
              <h1 className="font-serif text-2xl font-normal text-foreground">
                {t.heading}
              </h1>
              <Badge variant="brass">
                <span className="font-mono tabular-nums">
                  {step + 1}/{STEPS.length}
                </span>
              </Badge>
            </div>
            <h2 className="hidden font-serif text-2xl font-normal text-foreground lg:block">
              {locale === "gu" ? STEPS[step].gu : STEPS[step].en}
            </h2>
            <p className="text-xs text-muted-foreground lg:hidden">
              {t.subtitle}
            </p>

            {/* Mobile Progress Bar */}
            <div className="mt-1 grid grid-cols-5 gap-1.5 lg:hidden">
              {STEPS.map((label, idx) => (
                <div key={label.en} className="flex flex-col gap-1">
                  <div
                    className={cn(
                      "h-1.5 rounded-full transition-colors",
                      idx <= step ? "bg-primary" : "bg-muted"
                    )}
                  />
                  <span
                    className={cn(
                      "hidden text-[11px] font-medium sm:inline",
                      idx === step ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {locale === "gu" ? label.gu : label.en}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-danger-foreground/25 bg-danger p-3 text-xs text-danger-foreground"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {/* Step 1: Personal */}
          {step === 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="ob-name" label={t.fullName} required>
                <Input
                  id="ob-name"
                  value={draft.fullName}
                  aria-invalid={invalidFieldId === "ob-name"}
                  className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                  onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                />
              </FormField>

              <FormField id="ob-dob" label={t.dob} hint={t.dobHint}>
                <Input
                  id="ob-dob"
                  type="date"
                  value={draft.dateOfBirth}
                  aria-invalid={invalidFieldId === "ob-dob"}
                  className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                  onChange={(e) =>
                    setDraft({ ...draft, dateOfBirth: e.target.value })
                  }
                />
              </FormField>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  {t.gender}
                </label>
                <Select
                  value={draft.gender || "prefer_not_to_say"}
                  onValueChange={(val) =>
                    setDraft({
                      ...draft,
                      gender: (val ?? "prefer_not_to_say") as OnboardingDraft["gender"],
                    })
                  }
                >
                  <SelectTrigger aria-label={t.gender} className="min-h-11 sm:min-h-10">
                    <SelectValue>
                      {draft.gender === "male"
                        ? "Male"
                        : draft.gender === "female"
                          ? "Female"
                          : draft.gender === "other"
                            ? "Other"
                            : "Prefer not to say"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                    <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="ob-category" className="text-sm font-medium text-foreground">
                  {t.category} <span className="text-danger-foreground">*</span>
                </label>
                <Select
                  value={draft.reservationCategory}
                  onValueChange={(val) =>
                    setDraft({
                      ...draft,
                      reservationCategory: (val ??
                        "") as OnboardingDraft["reservationCategory"],
                    })
                  }
                >
                  <SelectTrigger
                    id="ob-category"
                    aria-label={t.category}
                    aria-invalid={invalidFieldId === "ob-category"}
                    className="min-h-11 sm:min-h-10"
                  >
                    <SelectValue placeholder={t.categoryPlaceholder}>
                      {draft.reservationCategory || t.categoryPlaceholder}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="General">General</SelectItem>
                    <SelectItem value="EWS">EWS</SelectItem>
                    <SelectItem value="SEBC">SEBC</SelectItem>
                    <SelectItem value="SC">SC</SelectItem>
                    <SelectItem value="ST">ST</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <span className="text-sm font-medium text-foreground">
                  {t.domicile} <span className="text-danger-foreground">*</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button
                    id="ob-domicile-yes"
                    type="button"
                    size="sm"
                    variant={draft.gujaratDomicile === true ? "default" : "outline"}
                    aria-pressed={draft.gujaratDomicile === true}
                    className="min-h-11 sm:min-h-9"
                    onClick={() => setDraft({ ...draft, gujaratDomicile: true })}
                  >
                    {t.domicileYes}
                  </Button>
                  <Button
                    id="ob-domicile-no"
                    type="button"
                    size="sm"
                    variant={draft.gujaratDomicile === false ? "default" : "outline"}
                    aria-pressed={draft.gujaratDomicile === false}
                    className="min-h-11 sm:min-h-9"
                    onClick={() => setDraft({ ...draft, gujaratDomicile: false })}
                  >
                    {t.domicileNo}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Step 2: Education */}
          {step === 1 ? (
            <div className="flex flex-col gap-4">
              {draft.educations.map((ed, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-md border border-border-subtle bg-background p-4 sm:grid-cols-2"
                >
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-foreground">
                      {t.qualLevel}
                    </label>
                    <Select
                      value={ed.level}
                      onValueChange={(val) => {
                        const next = [...draft.educations];
                        next[idx] = { ...ed, level: val ?? "Bachelor's Degree" };
                        setDraft({ ...draft, educations: next });
                      }}
                    >
                      <SelectTrigger aria-label={t.qualLevel} className="min-h-11 sm:min-h-10">
                        <SelectValue>{ed.level}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SSC (10th)">SSC (10th)</SelectItem>
                        <SelectItem value="HSC (12th)">HSC (12th)</SelectItem>
                        <SelectItem value="Bachelor's Degree">
                          Bachelor&apos;s Degree
                        </SelectItem>
                        <SelectItem value="Postgraduate">Postgraduate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <FormField id={`ob-deg-${idx}`} label={t.degree} required>
                    <Input
                      id={`ob-deg-${idx}`}
                      value={ed.degree}
                      placeholder={t.degreePlaceholder}
                      aria-invalid={invalidFieldId === `ob-deg-${idx}`}
                      className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                      onChange={(e) => {
                        const next = [...draft.educations];
                        next[idx] = { ...ed, degree: e.target.value };
                        setDraft({ ...draft, educations: next });
                      }}
                    />
                  </FormField>

                  <FormField id={`ob-spec-${idx}`} label={t.specialization}>
                    <Input
                      id={`ob-spec-${idx}`}
                      value={ed.specialization}
                      placeholder={t.specializationPlaceholder}
                      className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                      onChange={(e) => {
                        const next = [...draft.educations];
                        next[idx] = { ...ed, specialization: e.target.value };
                        setDraft({ ...draft, educations: next });
                      }}
                    />
                  </FormField>

                  <div className="flex items-end gap-2">
                    <FormField
                      id={`ob-yr-${idx}`}
                      label={t.passingYear}
                      className="flex-1"
                    >
                      <Input
                        id={`ob-yr-${idx}`}
                        value={ed.passingYear}
                        placeholder="2023"
                        aria-invalid={invalidFieldId === `ob-yr-${idx}`}
                        className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                        onChange={(e) => {
                          const next = [...draft.educations];
                          next[idx] = { ...ed, passingYear: e.target.value };
                          setDraft({ ...draft, educations: next });
                        }}
                      />
                    </FormField>
                    {draft.educations.length > 1 ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="min-h-11 min-w-11 sm:min-h-10 sm:min-w-10"
                        aria-label="Remove qualification"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            educations: draft.educations.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 w-fit sm:min-h-9"
                onClick={() =>
                  setDraft({
                    ...draft,
                    educations: [
                      ...draft.educations,
                      {
                        level: "HSC (12th)",
                        degree: "",
                        specialization: "",
                        passingYear: "",
                      },
                    ],
                  })
                }
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>{t.addQual}</span>
              </Button>
            </div>
          ) : null}

          {/* Step 3: Experience & Skills */}
          {step === 2 ? (
            <div className="flex flex-col gap-4">
              <FormField id="ob-comp" label={t.compQual} hint={t.compHint}>
                <Input
                  id="ob-comp"
                  value={draft.computerQualification}
                  placeholder={t.compPlaceholder}
                  className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                  onChange={(e) =>
                    setDraft({ ...draft, computerQualification: e.target.value })
                  }
                />
              </FormField>

              <FormField id="ob-lang" label={t.languages}>
                <Input
                  id="ob-lang"
                  value={draft.languages}
                  placeholder={t.languagesPlaceholder}
                  className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                  onChange={(e) => setDraft({ ...draft, languages: e.target.value })}
                />
              </FormField>

              <div className="flex items-center justify-between pt-2">
                <span className="text-sm font-medium text-foreground">
                  {t.workExp}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 sm:min-h-9"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      workExperiences: [
                        ...draft.workExperiences,
                        { role: "", organization: "", years: 1, isCurrent: false },
                      ],
                    })
                  }
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>{t.addExp}</span>
                </Button>
              </div>

              {draft.workExperiences.map((wx, idx) => (
                <div
                  key={idx}
                  className="grid items-end gap-3 rounded-md border border-border-subtle bg-background p-3.5 sm:grid-cols-3"
                >
                  <FormField id={`ob-wx-role-${idx}`} label={t.role}>
                    <Input
                      id={`ob-wx-role-${idx}`}
                      value={wx.role}
                      className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                      onChange={(e) => {
                        const next = [...draft.workExperiences];
                        next[idx] = { ...wx, role: e.target.value };
                        setDraft({ ...draft, workExperiences: next });
                      }}
                    />
                  </FormField>
                  <FormField id={`ob-wx-org-${idx}`} label={t.org}>
                    <Input
                      id={`ob-wx-org-${idx}`}
                      value={wx.organization}
                      className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                      onChange={(e) => {
                        const next = [...draft.workExperiences];
                        next[idx] = { ...wx, organization: e.target.value };
                        setDraft({ ...draft, workExperiences: next });
                      }}
                    />
                  </FormField>
                  <div className="flex items-end gap-2">
                    <FormField id={`ob-wx-yrs-${idx}`} label={t.years} className="flex-1">
                      <Input
                        id={`ob-wx-yrs-${idx}`}
                        type="number"
                        value={wx.years ?? ""}
                        className="min-h-11 text-base sm:min-h-10 sm:text-sm"
                        onChange={(e) => {
                          const next = [...draft.workExperiences];
                          next[idx] = {
                            ...wx,
                            years: e.target.value ? Number(e.target.value) : null,
                          };
                          setDraft({ ...draft, workExperiences: next });
                        }}
                      />
                    </FormField>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="min-h-11 min-w-11 sm:min-h-10 sm:min-w-10"
                      aria-label="Remove experience"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          workExperiences: draft.workExperiences.filter(
                            (_, i) => i !== idx
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {/* Step 4: Preferences */}
          {step === 3 ? (
            <div className="flex flex-col gap-5">
              <div>
                <p className="mb-2 text-sm font-medium text-foreground">
                  {t.prefAuth}
                </p>
                <div className="flex flex-wrap gap-2">
                  {AUTHORITIES.map((auth) => {
                    const selected = draft.preferredAuthorities.includes(auth);
                    return (
                      <Button
                        key={auth}
                        type="button"
                        size="sm"
                        variant={selected ? "default" : "outline"}
                        aria-pressed={selected}
                        className="min-h-11 sm:min-h-9"
                        onClick={() => toggleArrayValue("preferredAuthorities", auth)}
                      >
                        {auth}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-foreground">
                  {t.prefClass}
                </p>
                <div className="flex flex-wrap gap-2">
                  {JOB_CLASSES.map((cls) => {
                    const selected = draft.jobClasses.includes(cls);
                    return (
                      <Button
                        key={cls}
                        type="button"
                        size="sm"
                        variant={selected ? "default" : "outline"}
                        aria-pressed={selected}
                        className="min-h-11 sm:min-h-9"
                        onClick={() => toggleArrayValue("jobClasses", cls)}
                      >
                        {cls}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-foreground">
                  {t.prefLoc}
                </p>
                <div className="flex flex-wrap gap-2">
                  {LOCATIONS.map((loc) => {
                    const selected = draft.preferredLocations.includes(loc);
                    return (
                      <Button
                        key={loc}
                        type="button"
                        size="sm"
                        variant={selected ? "default" : "outline"}
                        aria-pressed={selected}
                        className="min-h-11 sm:min-h-9"
                        onClick={() => toggleArrayValue("preferredLocations", loc)}
                      >
                        {loc}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          {/* Step 5: Review & Consent */}
          {step === 4 ? (
            <div className="flex flex-col gap-4 text-sm">
              <div className="grid gap-3 rounded-md border border-border bg-background p-4 sm:grid-cols-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs text-muted-foreground">
                      {locale === "gu" ? STEPS[0].gu : STEPS[0].en}
                    </span>
                    <p className="font-semibold text-foreground">{draft.fullName}</p>
                    <p className="text-xs text-muted-foreground">
                      {draft.reservationCategory || "Not specified"} ·{" "}
                      {draft.gujaratDomicile ? t.domicileYes : t.domicileNo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="min-h-10 rounded px-2 text-xs font-medium text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t.edit}
                  </button>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs text-muted-foreground">
                      {locale === "gu" ? STEPS[1].gu : STEPS[1].en}
                    </span>
                    <p className="font-semibold text-foreground">
                      {draft.educations.map((e) => e.degree).filter(Boolean).join(", ")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-10 rounded px-2 text-xs font-medium text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t.edit}
                  </button>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs text-muted-foreground">
                      {locale === "gu" ? STEPS[2].gu : STEPS[2].en}
                    </span>
                    <p className="text-xs text-foreground">
                      {draft.computerQualification || "Computer cert not specified"} ·{" "}
                      {draft.languages || "Languages not specified"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-10 rounded px-2 text-xs font-medium text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t.edit}
                  </button>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs text-muted-foreground">
                      {locale === "gu" ? STEPS[3].gu : STEPS[3].en}
                    </span>
                    <p className="text-xs text-foreground">
                      {draft.preferredAuthorities.join(", ") || "All boards"} ·{" "}
                      {draft.jobClasses.join(", ") || "All classes"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="min-h-10 rounded px-2 text-xs font-medium text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t.edit}
                  </button>
                </div>
              </div>

              <Checkbox
                id="ob-consent"
                label={t.consent}
                checked={draft.privacyConsent}
                onCheckedChange={(c) =>
                  setDraft({ ...draft, privacyConsent: Boolean(c) })
                }
              />
            </div>
          ) : null}

          {/* Footer Controls */}
          <div className="flex items-center justify-between border-t border-border-subtle pt-4">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 sm:min-h-10"
              disabled={step === 0 || submitting}
              onClick={() => {
                setErrorMsg(null);
                setStep((s) => Math.max(0, s - 1));
              }}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>{t.back}</span>
            </Button>

            {step < STEPS.length - 1 ? (
              <Button
                type="button"
                variant="default"
                className="min-h-11 sm:min-h-10"
                onClick={handleNext}
              >
                <span>{t.next}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="default"
                className="min-h-11 sm:min-h-10"
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting ? (
                  <Loader2
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                )}
                <span>{submitting ? t.saving : t.save}</span>
              </Button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
