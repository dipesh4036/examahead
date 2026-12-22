"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Languages } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Switch } from "@/components/reui/switch";

interface OnboardingFormProps {
  defaultName: string;
  userEmail: string | null;
  registrationEnabled: boolean;
}

const CATEGORIES = ["General", "EWS", "SEBC", "SC", "ST"] as const;

export function OnboardingForm({
  defaultName,
  userEmail,
  registrationEnabled,
}: OnboardingFormProps) {
  const router = useRouter();
  const [lang, setLang] = React.useState<"en" | "gu">("en");
  const [fullName, setFullName] = React.useState(defaultName);
  const [dateOfBirth, setDateOfBirth] = React.useState("");
  const [reservationCategory, setReservationCategory] =
    React.useState<(typeof CATEGORIES)[number]>("General");
  const [gujaratDomicile, setGujaratDomicile] = React.useState(true);
  const [educationLevel, setEducationLevel] = React.useState("Graduate");
  const [degree, setDegree] = React.useState("");
  const [computerQualification, setComputerQualification] = React.useState("");
  const [privacyConsent, setPrivacyConsent] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!privacyConsent) {
      setError(
        lang === "gu"
          ? "આગળ વધવા માટે ગોપનીયતા સંમતિ જરૂરી છે."
          : "Please accept the privacy notice to complete onboarding."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          dateOfBirth,
          gender: "",
          reservationCategory,
          gujaratDomicile,
          educations: [
            {
              level: educationLevel,
              degree: degree.trim() || educationLevel,
              specialization: "",
              passingYear: "",
            },
          ],
          workExperiences: [],
          computerQualification: computerQualification.trim(),
          languages: "Gujarati, English",
          certifications: [],
          preferredAuthorities: [],
          examCategories: [],
          jobClasses: [],
          preferredLocations: [],
          privacyConsent: true,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to save onboarding details.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while saving onboarding profile.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Badge variant="primary-light">ExamAhead</Badge>
        <button
          type="button"
          onClick={() => setLang((prev) => (prev === "en" ? "gu" : "en"))}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted/60"
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          <span>{lang === "en" ? "ગુજરાતી" : "English"}</span>
        </button>
      </div>

      <Frame>
        <FrameHeader>
          <FrameTitle>
            {lang === "gu"
              ? "પ્રોફાઇલ સેટઅપ પૂર્ણ કરો"
              : "Complete your ExamAhead profile"}
          </FrameTitle>
          <FrameDescription>
            {lang === "gu"
              ? "તમારી લાયકાત અને વય મર્યાદા અનુસાર ભરતી મેળવવા માટે વિગતો દાખલ કરો."
              : "Enter your basic eligibility details for personalized Gujarat recruitment matching."}
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="space-y-5">
          {!registrationEnabled ? (
            <Alert variant="warning">
              <AlertTitle>Registration paused</AlertTitle>
              <AlertDescription>
                New public onboarding is currently disabled.
              </AlertDescription>
            </Alert>
          ) : null}

          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Unable to complete onboarding</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            {userEmail ? (
              <p className="text-xs text-muted-foreground">
                Signed in as: <span className="font-medium text-foreground">{userEmail}</span>
              </p>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="onb-name" className="text-sm font-medium text-foreground">
                {lang === "gu" ? "પૂરું નામ" : "Full name"} *
              </label>
              <input
                id="onb-name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="onb-dob" className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "જન્મ તારીખ (૧૮+ વર્ષ)" : "Date of birth (18+ only)"}
                </label>
                <input
                  id="onb-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="onb-cat" className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "કેટેગરી" : "Reservation category"}
                </label>
                <select
                  id="onb-cat"
                  value={reservationCategory}
                  onChange={(e) =>
                    setReservationCategory(e.target.value as (typeof CATEGORIES)[number])
                  }
                  className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="onb-edu" className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "શૈક્ષણિક લાયકાત" : "Highest qualification"}
                </label>
                <select
                  id="onb-edu"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
                >
                  <option value="10th Pass">10th Pass</option>
                  <option value="12th Pass">12th Pass</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Graduate">Graduate / Bachelor</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="onb-deg" className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "ડિગ્રી / શાખા" : "Degree or stream"}
                </label>
                <input
                  id="onb-deg"
                  type="text"
                  placeholder="e.g., B.Com, B.E. Civil, B.A."
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="onb-ccc" className="text-sm font-medium text-foreground">
                {lang === "gu" ? "કમ્પ્યુટર લાયકાત (CCC વગેરે)" : "Computer qualification (optional)"}
              </label>
              <input
                id="onb-ccc"
                type="text"
                placeholder="e.g., CCC"
                value={computerQualification}
                onChange={(e) => setComputerQualification(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "ગુજરાત ડોમિસાઇલ" : "Gujarat domicile"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {lang === "gu"
                    ? "અનામત અને વય છૂટછાટની ગણતરી માટે ઉપયોગી"
                    : "Used for Gujarat category and age relaxation checks"}
                </p>
              </div>
              <Switch
                checked={gujaratDomicile}
                onCheckedChange={(val) => setGujaratDomicile(Boolean(val))}
                aria-label="Gujarat domicile"
              />
            </div>

            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-border bg-muted/30 p-3 text-sm">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-primary"
              />
              <span className="min-w-0 break-words text-xs leading-5 text-muted-foreground">
                {lang === "gu"
                  ? "હું ૧૮ વર્ષ કે તેથી વધુ ઉંમરનો છું અને ExamAhead ના ગોપનીયતા નિયમો અનુસાર મારી પાત્રતા પ્રોફાઇલ સંગ્રહવા સંમત છું."
                  : "I confirm I am 18 years or older and consent to ExamAhead storing my profile details for eligibility checks and personal workspace tracking (DPDP Act, 2023)."}
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting || !registrationEnabled}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? lang === "gu"
                    ? "સાચવી રહ્યા છીએ..."
                    : "Saving..."
                  : lang === "gu"
                    ? "પ્રોફાઇલ પૂર્ણ કરો"
                    : "Complete Setup"}
              </span>
            </button>
          </form>
        </FramePanel>
      </Frame>
    </main>
  );
}
