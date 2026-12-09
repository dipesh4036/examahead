"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Plus,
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
import { onboardingSchema } from "@/features/onboarding/schema";

interface OnboardingDraft {
  fullName: string;
  dateOfBirth: string;
  gender: "male" | "female" | "other" | "prefer_not_to_say" | "";
  reservationCategory: "General" | "EWS" | "SEBC" | "SC" | "ST";
  gujaratDomicile: boolean;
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

const SESSION_KEY = "examahead:onboarding-draft:v1";

const STEPS = [
  "Personal",
  "Education",
  "Experience",
  "Preferences",
  "Review",
] as const;

const AUTHORITIES = ["GPSC", "GSSSB", "GPSSB", "GHC", "GPRB"];
const JOB_CLASSES = ["Class 1", "Class 2", "Class 3", "Class 4"];
const LOCATIONS = ["Ahmedabad", "Gandhinagar", "Vadodara", "Surat", "Rajkot"];

export function OnboardingWizard({
  initialName,
  initialEmail,
}: {
  initialName: string;
  initialEmail: string | null;
}) {
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [draft, setDraft] = React.useState<OnboardingDraft>(() => {
    const base: OnboardingDraft = {
      fullName: initialName,
      dateOfBirth: "",
      gender: "",
      reservationCategory: "General",
      gujaratDomicile: true,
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
      languages: "Gujarati, English",
      certifications: [],
      preferredAuthorities: ["GPSC", "GSSSB"],
      examCategories: ["Civil Services", "Clerical"],
      jobClasses: ["Class 3"],
      preferredLocations: ["Ahmedabad", "Gandhinagar"],
      privacyConsent: false,
    };
    if (typeof window !== "undefined") {
      try {
        const raw = window.sessionStorage.getItem(SESSION_KEY);
        if (raw) return { ...base, ...JSON.parse(raw) };
      } catch {
        // Ignore sessionStorage read errors
      }
    }
    return base;
  });

  React.useEffect(() => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(draft));
    } catch {
      // Ignore sessionStorage write errors
    }
  }, [draft]);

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

  const canContinue = () => {
    setErrorMsg(null);
    if (step === 0 && draft.fullName.trim().length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return false;
    }
    if (
      step === 1 &&
      (!draft.educations[0] || draft.educations[0].degree.trim().length === 0)
    ) {
      setErrorMsg("Please enter your primary degree or qualification.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!canContinue()) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    const parsed = onboardingSchema.safeParse(draft);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Please review required fields."
      );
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
        setErrorMsg(data.error ?? "Unable to save onboarding profile.");
        setSubmitting(false);
        return;
      }
      window.sessionStorage.removeItem(SESSION_KEY);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving profile.");
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background bg-architectural-grid p-4 md:p-8">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between pb-6">
        <ExamAheadLogo />
        <div className="flex items-center gap-2">
          {initialEmail ? (
            <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
              {initialEmail}
            </span>
          ) : null}
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 rounded-xl border border-border bg-card p-6 md:p-8">
        <div className="flex flex-col gap-2 border-b border-border-subtle pb-5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-serif text-2xl font-normal text-foreground md:text-3xl">
              Complete your aspirant profile
            </h1>
            <Badge variant="brass">
              Step {step + 1} of {STEPS.length}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Used only for informational eligibility matching. Unknown fields can be left blank and updated later.
          </p>

          {/* Progress Stepper */}
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {STEPS.map((label, idx) => (
              <div key={label} className="flex flex-col gap-1">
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
                  {label}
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
            <FormField id="ob-name" label="Full name" required>
              <Input
                id="ob-name"
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
              />
            </FormField>

            <FormField
              id="ob-dob"
              label="Date of birth"
              hint="Optional — used for age cut-off calculation."
            >
              <Input
                id="ob-dob"
                type="date"
                value={draft.dateOfBirth}
                onChange={(e) =>
                  setDraft({ ...draft, dateOfBirth: e.target.value })
                }
              />
            </FormField>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Gender</label>
              <Select
                value={draft.gender || "prefer_not_to_say"}
                onValueChange={(val) =>
                  setDraft({
                    ...draft,
                    gender: (val ?? "prefer_not_to_say") as OnboardingDraft["gender"],
                  })
                }
              >
                <SelectTrigger aria-label="Gender">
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
              <label className="text-sm font-medium text-foreground">
                Reservation category
              </label>
              <Select
                value={draft.reservationCategory}
                onValueChange={(val) =>
                  setDraft({
                    ...draft,
                    reservationCategory: (val ??
                      "General") as OnboardingDraft["reservationCategory"],
                  })
                }
              >
                <SelectTrigger aria-label="Reservation category">
                  <SelectValue>{draft.reservationCategory}</SelectValue>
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

            <div className="sm:col-span-2">
              <Checkbox
                label="Gujarat domicile resident"
                checked={draft.gujaratDomicile}
                onCheckedChange={(c) =>
                  setDraft({ ...draft, gujaratDomicile: Boolean(c) })
                }
              />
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
                    Qualification level
                  </label>
                  <Select
                    value={ed.level}
                    onValueChange={(val) => {
                      const next = [...draft.educations];
                      next[idx] = { ...ed, level: val ?? "Bachelor's Degree" };
                      setDraft({ ...draft, educations: next });
                    }}
                  >
                    <SelectTrigger aria-label="Qualification level">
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

                <FormField id={`ob-deg-${idx}`} label="Degree / Certificate" required>
                  <Input
                    id={`ob-deg-${idx}`}
                    value={ed.degree}
                    placeholder="e.g. B.Com, B.E. Civil, HSC"
                    onChange={(e) => {
                      const next = [...draft.educations];
                      next[idx] = { ...ed, degree: e.target.value };
                      setDraft({ ...draft, educations: next });
                    }}
                  />
                </FormField>

                <FormField id={`ob-spec-${idx}`} label="Specialization">
                  <Input
                    id={`ob-spec-${idx}`}
                    value={ed.specialization}
                    placeholder="e.g. Accounting, Civil Engineering"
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
                    label="Passing year"
                    className="flex-1"
                  >
                    <Input
                      id={`ob-yr-${idx}`}
                      value={ed.passingYear}
                      placeholder="2023"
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
              className="w-fit"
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
              <span>Add another qualification</span>
            </Button>
          </div>
        ) : null}

        {/* Step 3: Experience & Skills */}
        {step === 2 ? (
          <div className="flex flex-col gap-4">
            <FormField
              id="ob-comp"
              label="Computer qualification (CCC or equivalent)"
              hint="Optional — leave blank if not completed yet."
            >
              <Input
                id="ob-comp"
                value={draft.computerQualification}
                placeholder="e.g. CCC / Computer subject in Graduation"
                onChange={(e) =>
                  setDraft({ ...draft, computerQualification: e.target.value })
                }
              />
            </FormField>

            <FormField id="ob-lang" label="Language proficiency">
              <Input
                id="ob-lang"
                value={draft.languages}
                onChange={(e) => setDraft({ ...draft, languages: e.target.value })}
              />
            </FormField>

            <div className="flex items-center justify-between pt-2">
              <span className="text-sm font-medium text-foreground">
                Work experience (optional)
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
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
                <span>Add experience</span>
              </Button>
            </div>

            {draft.workExperiences.map((wx, idx) => (
              <div
                key={idx}
                className="grid items-end gap-3 rounded-md border border-border-subtle bg-background p-3.5 sm:grid-cols-3"
              >
                <FormField id={`ob-wx-role-${idx}`} label="Role">
                  <Input
                    id={`ob-wx-role-${idx}`}
                    value={wx.role}
                    onChange={(e) => {
                      const next = [...draft.workExperiences];
                      next[idx] = { ...wx, role: e.target.value };
                      setDraft({ ...draft, workExperiences: next });
                    }}
                  />
                </FormField>
                <FormField id={`ob-wx-org-${idx}`} label="Organization">
                  <Input
                    id={`ob-wx-org-${idx}`}
                    value={wx.organization}
                    onChange={(e) => {
                      const next = [...draft.workExperiences];
                      next[idx] = { ...wx, organization: e.target.value };
                      setDraft({ ...draft, workExperiences: next });
                    }}
                  />
                </FormField>
                <div className="flex items-end gap-2">
                  <FormField id={`ob-wx-yrs-${idx}`} label="Years" className="flex-1">
                    <Input
                      id={`ob-wx-yrs-${idx}`}
                      type="number"
                      value={wx.years ?? ""}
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
                Preferred recruiting authorities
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
                Preferred job classes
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
                Preferred locations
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
                  <span className="text-xs text-muted-foreground">Personal</span>
                  <p className="font-semibold text-foreground">{draft.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {draft.reservationCategory} ·{" "}
                    {draft.gujaratDomicile ? "Gujarat Domicile" : "Non-Domicile"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="text-xs font-medium text-brass-text hover:underline"
                >
                  Edit
                </button>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs text-muted-foreground">Education</span>
                  <p className="font-semibold text-foreground">
                    {draft.educations.map((e) => e.degree).join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-medium text-brass-text hover:underline"
                >
                  Edit
                </button>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs text-muted-foreground">
                    Skills &amp; Experience
                  </span>
                  <p className="text-xs text-foreground">
                    {draft.computerQualification || "Computer cert not specified"} ·{" "}
                    {draft.languages}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-medium text-brass-text hover:underline"
                >
                  Edit
                </button>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs text-muted-foreground">Preferences</span>
                  <p className="text-xs text-foreground">
                    {draft.preferredAuthorities.join(", ") || "All boards"} ·{" "}
                    {draft.jobClasses.join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-xs font-medium text-brass-text hover:underline"
                >
                  Edit
                </button>
              </div>
            </div>

            <Checkbox
              label="I understand ExamAhead is an independent platform and eligibility checks are informational only."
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
            disabled={step === 0 || submitting}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back</span>
          </Button>

          {step < STEPS.length - 1 ? (
            <Button type="button" variant="default" onClick={handleNext}>
              <span>Next</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="default"
              disabled={submitting}
              onClick={handleSubmit}
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-4" aria-hidden="true" />
              )}
              <span>{submitting ? "Saving..." : "Complete Onboarding"}</span>
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
