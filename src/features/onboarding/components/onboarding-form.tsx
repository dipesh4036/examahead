"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import {
  BOARD_OPTIONS,
  ONBOARDING_COPY,
  QUALIFICATION_OPTIONS,
  RESERVATION_OPTIONS,
  type OnboardingLocale,
} from "@/features/onboarding/i18n";

type FormState = {
  dateOfBirth: string;
  qualificationLevel: string;
  degree: string;
  specialization: string;
  reservationCategory: "" | "General" | "EWS" | "SEBC" | "SC" | "ST";
  preferredAuthorities: string[];
  language: OnboardingLocale;
  privacyConsent: boolean;
};

const INITIAL: FormState = {
  dateOfBirth: "",
  qualificationLevel: "",
  degree: "",
  specialization: "",
  reservationCategory: "",
  preferredAuthorities: [],
  language: "en",
  privacyConsent: false,
};

function calculateAge(dobIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return null;
  const dob = new Date(`${dobIso}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDelta = now.getUTCMonth() - dob.getUTCMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 && age < 130 ? age : null;
}

function FieldHelp({ label, help }: { label: string; help: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="type-meta text-muted-foreground">
        <span className="font-medium text-foreground">{label}:</span> {help}
      </p>
    </div>
  );
}

interface OptionChoice {
  value: string;
  en: string;
  gu: string;
}

function OptionGroup({
  name,
  legend,
  help,
  whyLabel,
  options,
  value,
  language,
  onChange,
  columns = false,
}: {
  name: string;
  legend: string;
  help: string;
  whyLabel: string;
  options: readonly OptionChoice[];
  value: string;
  language: OnboardingLocale;
  onChange: (value: string) => void;
  columns?: boolean;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="type-meta font-medium text-foreground">{legend}</legend>
      <FieldHelp label={whyLabel} help={help} />
      <div className={cn("grid gap-2", columns && "sm:grid-cols-2")}>
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={option.value || "none"}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors",
                checked
                  ? "border-primary/30 bg-primary/5 text-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted/40"
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                className="size-4 shrink-0 accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                checked={checked}
                onChange={() => onChange(option.value)}
              />
              <span className="min-w-0">
                {language === "gu" ? option.gu : option.en}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function OnboardingForm({
  callbackUrl,
  isEdit,
  initialLanguage,
}: {
  callbackUrl: string;
  isEdit: boolean;
  initialLanguage: OnboardingLocale;
}) {
  const router = useRouter();
  const [form, setForm] = React.useState<FormState>({
    ...INITIAL,
    language: initialLanguage,
  });
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  const t = ONBOARDING_COPY[form.language];
  const age = calculateAge(form.dateOfBirth);
  const isUnder18 = age !== null && age < 18;
  const isDobInvalid = form.dateOfBirth.length > 0 && age === null;

  const inputClassName =
    "min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";
  const radioClassName =
    "size-4 shrink-0 accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/30";
  const checkboxClassName =
    "size-4 shrink-0 rounded border-input accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/30";

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleBoard(code: string) {
    setForm((prev) => ({
      ...prev,
      preferredAuthorities: prev.preferredAuthorities.includes(code)
        ? prev.preferredAuthorities.filter((item) => item !== code)
        : [...prev.preferredAuthorities, code],
    }));
  }

  async function submit(skipOptional: boolean) {
    if (isSubmitting) return;
    setError(null);
    setSuccess(null);

    if (!form.privacyConsent) {
      setError(t.consentRequired);
      return;
    }
    if (!skipOptional && isDobInvalid) {
      setError(t.ageInvalid);
      return;
    }
    if (!skipOptional && isUnder18) {
      setError(t.ageUnder18);
      return;
    }

    const educations =
      skipOptional || (!form.qualificationLevel && !form.degree && !form.specialization)
        ? []
        : [
            {
              level: form.qualificationLevel,
              degree: form.degree,
              specialization: form.specialization,
              passingYear: "",
            },
          ];

    const payload = {
      fullName: "",
      dateOfBirth: skipOptional ? "" : form.dateOfBirth,
      gender: "" as const,
      reservationCategory: skipOptional ? ("" as const) : form.reservationCategory,
      gujaratDomicile: true,
      educations,
      workExperiences: [],
      computerQualification: "",
      languages: "",
      certifications: [],
      preferredAuthorities: skipOptional ? [] : form.preferredAuthorities,
      examCategories: [],
      jobClasses: [],
      preferredLocations: [],
      language: form.language,
      privacyConsent: true as const,
    };

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, callbackUrl }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; redirectTo?: string }
        | null;

      if (!response.ok || !data?.ok) {
        setError(data?.error || t.errorGeneric);
        return;
      }

      setSuccess(t.successSaved);
      router.push(data.redirectTo || callbackUrl || "/dashboard");
      router.refresh();
    } catch {
      setError(t.errorGeneric);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="type-meta text-muted-foreground">ExamAhead</p>
          <h1 className="type-page-heading text-foreground">
            {isEdit ? t.editTitle : t.pageTitle}
          </h1>
          <p className="type-body text-muted-foreground">
            {isEdit ? t.editDescription : t.pageDescription}
          </p>
        </div>
        <fieldset className="flex w-full flex-col gap-1 sm:w-auto sm:min-w-44">
          <legend className="type-meta font-medium text-foreground">
            {t.languageLabel}
          </legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "en", en: "English", gu: "English" },
                { value: "gu", en: "ગુજરાતી", gu: "ગુજરાતી" },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors",
                  form.language === option.value
                    ? "border-primary/30 bg-primary/5 text-foreground"
                    : "border-border bg-background text-foreground hover:bg-muted/40"
                )}
              >
                <input
                  type="radio"
                  name="language"
                  value={option.value}
                  className={radioClassName}
                  checked={form.language === option.value}
                  onChange={() => setField("language", option.value)}
                />
                <span>{option.en}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <Alert variant="info">
        <AlertTitle>{t.optionalNote}</AlertTitle>
        <AlertDescription>
          <p>{t.noSensitiveNote}</p>
          <p>{t.notAsked}</p>
        </AlertDescription>
      </Alert>

      {error ? (
        <Alert variant="destructive" role="status" aria-live="polite">
          <AlertTitle>{t.errorGeneric}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {success ? (
        <Alert variant="success" role="status" aria-live="polite">
          <AlertTitle>{t.successSaved}</AlertTitle>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      ) : null}

      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(false);
        }}
        noValidate
      >
        <Frame>
          <FrameHeader>
            <FrameTitle>{t.sections.profile}</FrameTitle>
            <FrameDescription>{t.fields.dateOfBirth.help}</FrameDescription>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-4">
            <FieldHelp label={t.whyWeAsk} help={t.fields.dateOfBirth.help} />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="dateOfBirth" className="type-meta font-medium text-foreground">
                {t.fields.dateOfBirth.label}
              </label>
              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                autoComplete="bday"
                className={inputClassName}
                value={form.dateOfBirth}
                onChange={(event) => setField("dateOfBirth", event.target.value)}
                max={new Date().toISOString().slice(0, 10)}
                aria-describedby="dob-help dob-age"
              />
              <p id="dob-help" className="type-meta text-muted-foreground">
                {t.notAsked}
              </p>
              <div id="dob-age" className="min-h-5">
                {age !== null ? (
                  <Badge variant={isUnder18 ? "warning-light" : "info-light"}>
                    {t.ageLabel}: {age}
                  </Badge>
                ) : form.dateOfBirth ? (
                  <span className="type-meta text-muted-foreground">
                    {t.ageInvalid}
                  </span>
                ) : null}
              </div>
              {isUnder18 ? (
                <p className="type-meta text-warning-foreground" role="status" aria-live="polite">
                  {t.ageUnder18}
                </p>
              ) : null}
            </div>

            <OptionGroup
              name="reservationCategory"
              legend={t.fields.reservation.label}
              help={t.fields.reservation.help}
              whyLabel={t.whyWeAsk}
              options={RESERVATION_OPTIONS}
              value={form.reservationCategory}
              language={form.language}
              columns
              onChange={(value) =>
                setField(
                  "reservationCategory",
                  value as FormState["reservationCategory"]
                )
              }
            />
          </FramePanel>
        </Frame>

        <Frame>
          <FrameHeader>
            <FrameTitle>{t.sections.education}</FrameTitle>
            <FrameDescription>{t.fields.qualification.help}</FrameDescription>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-4">
            <OptionGroup
              name="qualificationLevel"
              legend={t.fields.qualification.label}
              help={t.fields.qualification.help}
              whyLabel={t.whyWeAsk}
              options={QUALIFICATION_OPTIONS}
              value={form.qualificationLevel}
              language={form.language}
              columns
              onChange={(value) => setField("qualificationLevel", value)}
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="degree" className="type-meta font-medium text-foreground">
                {t.fields.degree.label}
              </label>
              <FieldHelp label={t.whyWeAsk} help={t.fields.degree.help} />
              <input
                id="degree"
                name="degree"
                type="text"
                autoComplete="off"
                className={inputClassName}
                maxLength={120}
                value={form.degree}
                onChange={(event) => setField("degree", event.target.value)}
                placeholder={form.language === "gu" ? "દા.ત. B.Com / ITI Electrician" : "e.g. B.Com / ITI Electrician"}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="specialization" className="type-meta font-medium text-foreground">
                {t.fields.specialization.label}
              </label>
              <FieldHelp label={t.whyWeAsk} help={t.fields.specialization.help} />
              <input
                id="specialization"
                name="specialization"
                type="text"
                autoComplete="off"
                className={inputClassName}
                maxLength={120}
                value={form.specialization}
                onChange={(event) => setField("specialization", event.target.value)}
                placeholder={form.language === "gu" ? "દા.ત. એકાઉન્ટ્સ, સિવિલ, કમ્પ્યુટર" : "e.g. Accounts, Civil, Computer"}
              />
            </div>
          </FramePanel>
        </Frame>

        <Frame>
          <FrameHeader>
            <FrameTitle>{t.sections.preferences}</FrameTitle>
            <FrameDescription>{t.fields.boards.help}</FrameDescription>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-4">
            <FieldHelp label={t.whyWeAsk} help={t.fields.boards.help} />
            <fieldset className="flex flex-col gap-3">
              <legend className="type-meta font-medium text-foreground">
                {t.fields.boards.label}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {BOARD_OPTIONS.map((board) => {
                  const checked = form.preferredAuthorities.includes(board.code);
                  return (
                    <label
                      key={board.code}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors",
                        checked
                          ? "border-primary/30 bg-primary/5 text-foreground"
                          : "border-border bg-background text-foreground hover:bg-muted/40"
                      )}
                    >
                      <input
                        type="checkbox"
                        className={checkboxClassName}
                        checked={checked}
                        onChange={() => toggleBoard(board.code)}
                      />
                      <span className="min-w-0">
                        {form.language === "gu" ? board.gu : board.en}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </FramePanel>
        </Frame>

        <Frame>
          <FrameHeader>
            <FrameTitle>{t.sections.consent}</FrameTitle>
            <FrameDescription>{t.consentHelp}</FrameDescription>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-3">
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-foreground">
              <input
                type="checkbox"
                className={`${checkboxClassName} mt-1`}
                checked={form.privacyConsent}
                onChange={(event) => setField("privacyConsent", event.target.checked)}
                aria-describedby="consent-help"
                required
              />
              <span className="min-w-0">
                {t.consentLabel}{" "}
                <Link href="/privacy-policy" className="text-primary underline underline-offset-2">
                  {form.language === "gu" ? "ગોપનીયતા નીતિ" : "Privacy Policy"}
                </Link>
                .
              </span>
            </label>
            <p id="consent-help" className="type-meta text-muted-foreground">
              {t.consentHelp}
            </p>
          </FramePanel>
          <FrameFooter className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="type-meta text-muted-foreground">
              {t.optionalNote}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-md border border-input bg-background px-4 py-2 type-body font-medium text-foreground transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                disabled={isSubmitting}
                onClick={() => void submit(true)}
              >
                {t.skip}
              </button>
              <button
                type="submit"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 py-2 type-body font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                disabled={isSubmitting}
              >
                {isSubmitting ? t.saving : t.saveContinue}
              </button>
            </div>
          </FrameFooter>
        </Frame>
      </form>
    </div>
  );
}
