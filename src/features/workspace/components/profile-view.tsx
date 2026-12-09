"use client";

import * as React from "react";
import { CheckCircle2, Info, Plus, Trash2 } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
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
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { AspirantProfile } from "@/features/workspace/types";

function computeCompleteness(profile: AspirantProfile): {
  completed: number;
  total: number;
  percent: number;
} {
  const checks = [
    Boolean(profile.name.trim()),
    Boolean(profile.dob.trim()),
    Boolean(profile.gender),
    Boolean(profile.category),
    profile.qualifications.length > 0 &&
      Boolean(profile.qualifications[0]?.degree.trim()),
    Boolean(profile.computerQualification.trim()),
    Boolean(profile.languages.trim()),
    Boolean(profile.preferredExams.trim()),
    Boolean(profile.preferredAuthorities.trim()),
    Boolean(profile.preferredLocations.trim()),
  ];
  const completed = checks.filter(Boolean).length;
  return {
    completed,
    total: checks.length,
    percent: Math.round((completed / checks.length) * 100),
  };
}

export function ProfileView() {
  const { locale, profile, updateProfile } = useDashboard();
  const [edits, setEdits] = React.useState<AspirantProfile | null>(null);
  const [savedNotice, setSavedNotice] = React.useState(false);

  const draft = edits ?? profile;
  const setDraft = (
    updater: AspirantProfile | ((prev: AspirantProfile) => AspirantProfile)
  ) => {
    setEdits((prev) =>
      typeof updater === "function" ? updater(prev ?? profile) : updater
    );
  };

  const nameError =
    draft.name.trim().length < 2 ? "Name must be at least 2 characters." : undefined;

  const completeness = computeCompleteness(draft);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameError) return;
    updateProfile(draft);
    setEdits(null);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const addQualification = () => {
    setDraft((prev) => ({
      ...prev,
      qualifications: [
        ...prev.qualifications,
        {
          id: `q-${Date.now()}`,
          level: "Diploma / Certificate",
          degree: "",
          specialization: "",
          passingYear: "",
        },
      ],
    }));
  };

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "ઉમેદવાર પ્રોફાઇલ" : "Aspirant Profile"}
        description="Informational eligibility profile. Demo profile only — do not enter Aadhaar, PAN, or sensitive personal records."
        actions={
          <div className="flex items-center gap-3 rounded-md border border-border bg-card px-3.5 py-2 text-xs">
            <span className="text-muted-foreground">Completeness</span>
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {completeness.completed}/{completeness.total} ({completeness.percent}%)
            </span>
          </div>
        }
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-md border border-dashed border-border bg-card px-4 py-3 text-xs text-muted-foreground"
      >
        <Info className="mt-0.5 size-4 shrink-0 text-brass-text" aria-hidden="true" />
        <span>
          ExamAhead never collects Aadhaar numbers, document scans, or bank details for eligibility matching.
        </span>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* Personal */}
        <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">
            Personal Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField id="prof-name" label="Full name" error={nameError} required>
              <Input
                id="prof-name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                aria-invalid={Boolean(nameError)}
              />
            </FormField>

            <FormField id="prof-dob" label="Date of birth">
              <Input
                id="prof-dob"
                type="date"
                value={draft.dob}
                onChange={(e) => setDraft({ ...draft, dob: e.target.value })}
              />
            </FormField>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Gender</label>
              <Select
                value={draft.gender}
                onValueChange={(val) =>
                  setDraft({
                    ...draft,
                    gender: (val ?? "male") as AspirantProfile["gender"],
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
                value={draft.category}
                onValueChange={(val) =>
                  setDraft({
                    ...draft,
                    category: (val ?? "General") as AspirantProfile["category"],
                  })
                }
              >
                <SelectTrigger aria-label="Reservation category">
                  <SelectValue>{draft.category}</SelectValue>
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
          </div>

          <Checkbox
            label="Gujarat domicile resident"
            checked={draft.gujaratDomicile}
            onCheckedChange={(c) =>
              setDraft({ ...draft, gujaratDomicile: Boolean(c) })
            }
          />
        </section>

        {/* Education */}
        <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">
              Education &amp; Certifications
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addQualification}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Add qualification</span>
            </Button>
          </div>

          <div className="flex flex-col gap-3">
            {draft.qualifications.map((q, idx) => (
              <div
                key={q.id}
                className="grid items-end gap-3 rounded-md border border-border-subtle bg-background p-3.5 sm:grid-cols-4"
              >
                <FormField id={`q-deg-${q.id}`} label="Degree / Level">
                  <Input
                    id={`q-deg-${q.id}`}
                    value={q.degree}
                    onChange={(e) => {
                      const next = [...draft.qualifications];
                      next[idx] = { ...q, degree: e.target.value };
                      setDraft({ ...draft, qualifications: next });
                    }}
                  />
                </FormField>
                <FormField id={`q-spec-${q.id}`} label="Specialization">
                  <Input
                    id={`q-spec-${q.id}`}
                    value={q.specialization}
                    onChange={(e) => {
                      const next = [...draft.qualifications];
                      next[idx] = { ...q, specialization: e.target.value };
                      setDraft({ ...draft, qualifications: next });
                    }}
                  />
                </FormField>
                <FormField id={`q-yr-${q.id}`} label="Passing year">
                  <Input
                    id={`q-yr-${q.id}`}
                    value={q.passingYear}
                    onChange={(e) => {
                      const next = [...draft.qualifications];
                      next[idx] = { ...q, passingYear: e.target.value };
                      setDraft({ ...draft, qualifications: next });
                    }}
                  />
                </FormField>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={draft.qualifications.length <= 1}
                    aria-label="Remove qualification"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        qualifications: draft.qualifications.filter(
                          (item) => item.id !== q.id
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

          <FormField id="prof-certs" label="Additional certifications">
            <Input
              id="prof-certs"
              value={draft.certifications}
              onChange={(e) =>
                setDraft({ ...draft, certifications: e.target.value })
              }
            />
          </FormField>
        </section>

        {/* Experience & Preferences */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">
              Experience &amp; Skills
            </h2>
            <FormField id="prof-exp" label="Relevant work experience">
              <Input
                id="prof-exp"
                value={draft.workExperience}
                onChange={(e) =>
                  setDraft({ ...draft, workExperience: e.target.value })
                }
              />
            </FormField>
            <FormField id="prof-comp" label="Computer qualification (CCC / Equivalent)">
              <Input
                id="prof-comp"
                value={draft.computerQualification}
                onChange={(e) =>
                  setDraft({ ...draft, computerQualification: e.target.value })
                }
              />
            </FormField>
            <FormField id="prof-lang" label="Language proficiency">
              <Input
                id="prof-lang"
                value={draft.languages}
                onChange={(e) => setDraft({ ...draft, languages: e.target.value })}
              />
            </FormField>
          </section>

          <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">
              Exam Preferences
            </h2>
            <FormField id="prof-exams" label="Preferred examinations">
              <Input
                id="prof-exams"
                value={draft.preferredExams}
                onChange={(e) =>
                  setDraft({ ...draft, preferredExams: e.target.value })
                }
              />
            </FormField>
            <FormField id="prof-auth" label="Recruiting authorities">
              <Input
                id="prof-auth"
                value={draft.preferredAuthorities}
                onChange={(e) =>
                  setDraft({ ...draft, preferredAuthorities: e.target.value })
                }
              />
            </FormField>
            <FormField id="prof-loc" label="Preferred locations">
              <Input
                id="prof-loc"
                value={draft.preferredLocations}
                onChange={(e) =>
                  setDraft({ ...draft, preferredLocations: e.target.value })
                }
              />
            </FormField>
          </section>
        </div>

        <div className="flex items-center justify-end gap-3">
          {savedNotice ? (
            <Badge variant="success">
              <CheckCircle2 aria-hidden="true" />
              <span>Profile saved locally</span>
            </Badge>
          ) : null}
          <Button type="submit" variant="default" disabled={Boolean(nameError)}>
            Save Profile
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}
