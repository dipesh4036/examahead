"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { AlertTriangle, Bell, CheckCircle2, Download, LoaderCircle, LogOut, ShieldAlert, Trash2, UserRound } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { Switch } from "@/components/reui/switch";
import { profileUpdateSchema } from "@/features/onboarding/schema";
import type { NotificationPrefs, ProfilePageData, ProfileRecord } from "@/features/profile/types";

type SaveState = { kind: "idle" } | { kind: "saving" } | { kind: "error"; message: string } | { kind: "success"; message: string };

const DEFAULT_PREFS: NotificationPrefs = {
  appDeadlines: true,
  feeDeadlines: true,
  admitCards: true,
  results: true,
  corrigenda: true,
  examSchedules: true,
};

async function fetchNotificationPrefs(): Promise<NotificationPrefs> {
  const res = await fetch("/api/workspace/notifications", { cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as {
    preferences?: Partial<NotificationPrefs> | null;
    error?: string;
  };
  if (!res.ok) throw new Error(data.error || "Failed to load notification preferences.");
  const p = data.preferences ?? {};
  return {
    appDeadlines: p.appDeadlines ?? true,
    feeDeadlines: p.feeDeadlines ?? true,
    admitCards: p.admitCards ?? true,
    results: p.results ?? true,
    corrigenda: p.corrigenda ?? true,
    examSchedules: p.examSchedules ?? true,
  };
}

const PREF_LABELS: Array<{ key: keyof NotificationPrefs; en: string; gu: string; hint: string }> = [
  { key: "appDeadlines", en: "Application deadlines", gu: "અરજીની અંતિમ તારીખ", hint: "Reminders before last date to apply." },
  { key: "feeDeadlines", en: "Fee deadlines", gu: "ફી ભરવાની અંતિમ તારીખ", hint: "Alerts for fee payment cutoffs." },
  { key: "admitCards", en: "Admit cards", gu: "એડમિટ કાર્ડ", hint: "When call letters/admit cards are published." },
  { key: "results", en: "Results", gu: "પરિણામ", hint: "Result and merit list updates." },
  { key: "corrigenda", en: "Corrigenda", gu: "સુધારા", hint: "Official corrections to notifications." },
  { key: "examSchedules", en: "Exam schedules", gu: "પરીક્ષાનું સમયપત્રક", hint: "Exam date and schedule changes." },
];

const CATEGORY_OPTIONS = ["General", "EWS", "SEBC", "SC", "ST"] as const;
const GENDER_OPTIONS = [
  { value: "", label: "Prefer not to say / ન જણાવવું" },
  { value: "male", label: "Male / પુરુષ" },
  { value: "female", label: "Female / સ્ત્રી" },
  { value: "other", label: "Other / અન્ય" },
  { value: "prefer_not_to_say", label: "Prefer not to say / ન જણાવવું" },
] as const;

function calculateAge(dobIso: string | null): number | null {
  if (!dobIso) return null;
  const dob = new Date(`${dobIso}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) age -= 1;
  return age >= 0 && age < 120 ? age : null;
}

function formatDob(dobIso: string | null): string {
  if (!dobIso) return "Not added / ઉમેરેલ નથી";
  const d = new Date(`${dobIso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dobIso;
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(d);
}

function statusBadge(status: "eligible" | "not_eligible" | "needs_verification") {
  if (status === "eligible") return <Badge variant="success-light">Eligible / પાત્ર</Badge>;
  if (status === "not_eligible") return <Badge variant="destructive-light">Not Eligible / અપાત્ર</Badge>;
  return <Badge variant="warning-light">Needs Verification / ચકાસણી જરૂરી</Badge>;
}

function profileToForm(profile: ProfileRecord | null, fallbackName: string | null) {
  return {
    fullName: profile?.fullName ?? fallbackName ?? "",
    dateOfBirth: profile?.dateOfBirth ?? "",
    gender: (profile?.gender ?? "") as "" | "male" | "female" | "other" | "prefer_not_to_say",
    reservationCategory: (profile?.reservationCategory ?? "General") as (typeof CATEGORY_OPTIONS)[number],
    gujaratDomicile: profile?.gujaratDomicile ?? true,
    educations: (profile?.educations?.length ? profile.educations : [{ id: "new-1", level: "", degree: "", specialization: "", passingYear: null }]).map((e) => ({
      level: e.level,
      degree: e.degree,
      specialization: e.specialization ?? "",
      passingYear: e.passingYear ? String(e.passingYear) : "",
    })),
    workExperiences: (profile?.workExperiences ?? []).map((w) => ({
      role: w.role,
      organization: w.organization ?? "",
      years: w.years ?? null,
      isCurrent: w.isCurrent,
    })),
    computerQualification: profile?.computerQualification ?? "",
    languages: profile?.languages ?? "",
    certifications: (profile?.certifications ?? []).map((c) => ({
      name: c.name,
      issuer: c.issuer ?? "",
      year: c.year ? String(c.year) : "",
    })),
    preferredAuthorities: profile?.user.preferences?.preferredAuthorities ?? [],
    examCategories: profile?.user.preferences?.examCategories ?? [],
    jobClasses: profile?.user.preferences?.jobClasses ?? [],
    preferredLocations: profile?.user.preferences?.preferredLocations ?? [],
  };
}

type FormState = ReturnType<typeof profileToForm>;

function FieldLabel({ htmlFor, en, gu }: { htmlFor: string; en: string; gu: string }) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col gap-0.5 text-sm font-medium text-foreground">
      <span>{en}</span>
      <span className="text-xs font-normal text-muted-foreground">{gu}</span>
    </label>
  );
}

function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={[
        "min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground",
        "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        props.className ?? "",
      ].join(" ")}
    />
  );
}

function ChoiceGroup({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: React.ReactNode;
  options: ReadonlyArray<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="flex flex-col gap-0.5 text-sm font-medium text-foreground">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={option.value || "none"}
              className={[
                "flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors",
                checked
                  ? "border-primary/30 bg-primary/5 text-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted/40",
              ].join(" ")}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="size-4 shrink-0 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function SectionPanel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Frame>
      <FrameHeader>
        <FrameTitle className="text-base font-semibold">{title}</FrameTitle>
        <FrameDescription>{description}</FrameDescription>
      </FrameHeader>
      <FramePanel className="flex flex-col gap-4">{children}</FramePanel>
    </Frame>
  );
}

export function ProfileWorkspace({
  initialData,
  mode = "full",
}: {
  initialData: ProfilePageData;
  mode?: "full" | "settings";
}) {
  const [profile, setProfile] = React.useState<ProfileRecord | null>(initialData.profile);
  const [editing, setEditing] = React.useState(false);
  const [form, setForm] = React.useState<FormState>(() => profileToForm(initialData.profile, initialData.name));
  const [saveState, setSaveState] = React.useState<SaveState>({ kind: "idle" });
  const [prefs, setPrefs] = React.useState<NotificationPrefs | null>(null);
  const [prefsLoading, setPrefsLoading] = React.useState(true);
  const [prefsError, setPrefsError] = React.useState<string | null>(null);
  const [pushSupported, setPushSupported] = React.useState(false);
  const [pushPermission, setPushPermission] = React.useState<NotificationPermission | "unsupported">("unsupported");
  const [pushSubscribed, setPushSubscribed] = React.useState(false);
  const [pushBusy, setPushBusy] = React.useState(false);
  const [consentBusy, setConsentBusy] = React.useState(false);
  const [deleteBusy, setDeleteBusy] = React.useState(false);
  const router = useRouter();

  const age = calculateAge(profile?.dateOfBirth ?? null);
  const formAge = calculateAge(form.dateOfBirth || null);

  const loadPrefs = React.useCallback(async () => {
    setPrefsLoading(true);
    setPrefsError(null);
    try {
      const loaded = await fetchNotificationPrefs();
      setPrefs(loaded);
    } catch (err) {
      setPrefsError((err as Error).message || "Unable to load notification preferences.");
      setPrefs(DEFAULT_PREFS);
    } finally {
      setPrefsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const loaded = await fetchNotificationPrefs();
        if (!cancelled) {
          setPrefs(loaded);
          setPrefsError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setPrefsError((err as Error).message || "Unable to load notification preferences.");
          setPrefs(DEFAULT_PREFS);
        }
      } finally {
        if (!cancelled) setPrefsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      const supported = typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      setPushSupported(supported);
      if (!supported) { setPushPermission("unsupported"); return; }
      setPushPermission(Notification.permission);
      navigator.serviceWorker.ready.then(async (reg) => {
        const sub = await reg.pushManager.getSubscription();
        if (!cancelled) setPushSubscribed(Boolean(sub));
      }).catch(() => { if (!cancelled) setPushSubscribed(false); });
    });
    return () => { cancelled = true; };
  }, []);

  async function updatePref(key: keyof NotificationPrefs, value: boolean) {
    if (!prefs) return;
    const prev = prefs;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      const res = await fetch("/api/workspace/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_prefs", prefs: { [key]: value } }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to save preference.");
    } catch (err) {
      setPrefs(prev);
      setPrefsError((err as Error).message || "Could not save preference.");
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaveState({ kind: "saving" });
    const payload = {
      ...form,
      dateOfBirth: form.dateOfBirth || "",
      gender: form.gender || "",
      educations: form.educations.map((ed) => ({
        level: ed.level.trim(),
        degree: ed.degree.trim(),
        specialization: ed.specialization?.trim() || "",
        passingYear: ed.passingYear?.trim() || "",
      })),
      workExperiences: form.workExperiences.map((w) => ({
        role: w.role.trim(),
        organization: w.organization?.trim() || "",
        years: typeof w.years === "number" && !Number.isNaN(w.years) ? w.years : null,
        isCurrent: Boolean(w.isCurrent),
      })),
      certifications: form.certifications.map((c) => ({
        name: c.name.trim(),
        issuer: c.issuer?.trim() || "",
        year: c.year?.trim() || "",
      })),
    };

    const parsed = profileUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message ?? "Please check the form fields.";
      setSaveState({ kind: "error", message: first });
      return;
    }

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; details?: { formErrors?: string[] } };
      if (!res.ok) throw new Error(data.error || "Failed to save profile.");
      // Refresh profile view from server-truth via a lightweight GET
      const getRes = await fetch("/api/profile", { cache: "no-store" });
      const getData = (await getRes.json().catch(() => ({}))) as { profile?: ProfileRecord | null };
      if (getRes.ok && getData.profile) {
        setProfile(getData.profile);
        setForm(profileToForm(getData.profile, getData.profile.fullName));
      } else {
        // Optimistic local update fallback
        setProfile((prev) => prev ? {
          ...prev,
          fullName: parsed.data.fullName,
          dateOfBirth: parsed.data.dateOfBirth || null,
          gender: parsed.data.gender || null,
          reservationCategory: parsed.data.reservationCategory,
          gujaratDomicile: parsed.data.gujaratDomicile,
          computerQualification: parsed.data.computerQualification || null,
          languages: parsed.data.languages || null,
        } : prev);
      }
      setEditing(false);
      setSaveState({ kind: "success", message: "Profile saved. / પ્રોફાઇલ સાચવાઈ." });
    } catch (err) {
      setSaveState({ kind: "error", message: (err as Error).message || "Could not save profile." });
    }
  }

  async function handleExport() {
    try {
      const res = await fetch("/api/profile/export", { cache: "no-store" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Export failed.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "examahead-personal-data.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      window.alert((err as Error).message || "Could not export data.");
    }
  }

  async function handleWithdrawConsent() {
    const ok = window.confirm(
      "Withdraw consent and clear your saved profile data? You will be redirected to onboarding. / સંમતિ પાછી ખેંચીને પ્રોફાઇલ ડેટા સાફ કરવો છે?"
    );
    if (!ok) return;
    setConsentBusy(true);
    try {
      const res = await fetch("/api/profile/consent", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Consent withdrawal failed.");
      router.replace("/onboarding");
    } catch (err) {
      window.alert((err as Error).message || "Could not withdraw consent.");
    } finally {
      setConsentBusy(false);
    }
  }

  async function handleDeleteAccount() {
    const typed = window.prompt(
      "This permanently deletes your account and personal data. Type DELETE to confirm. / તમારું એકાઉન્ટ કાયમ માટે દૂર કરવા DELETE લખો."
    );
    if (typed !== "DELETE") return;
    setDeleteBusy(true);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Account deletion failed.");
      await signOut({ callbackUrl: "/" });
    } catch (err) {
      window.alert((err as Error).message || "Could not delete account.");
      setDeleteBusy(false);
    }
  }

  async function handleUnsubscribePush() {
    if (!pushSupported) return;
    setPushBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe().catch(() => undefined);
        await fetch("/api/notifications/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        }).catch(() => undefined);
      }
      setPushSubscribed(false);
      setPushPermission(Notification.permission);
    } finally {
      setPushBusy(false);
    }
  }

  const personalSection = (
    <SectionPanel
      title="Personal information / વ્યક્તિગત માહિતી"
      description="Used for official recruitment matching and communication. / સત્તાવાર ભરતી મેચિંગ અને સંદેશાવ્યવહાર માટે."
    >
      {saveState.kind === "success" && (
        <Alert variant="success">
          <CheckCircle2 className="size-4" />
          <AlertTitle>Saved</AlertTitle>
          <AlertDescription>{saveState.message}</AlertDescription>
        </Alert>
      )}
      {saveState.kind === "error" && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" />
          <AlertTitle>Could not save / સાચવી શકાયું નથી</AlertTitle>
          <AlertDescription className="flex flex-col gap-2">
            <span>{saveState.message}</span>
            <button type="button" className="inline-flex min-h-11 items-center self-start rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted" onClick={() => setSaveState({ kind: "idle" })}>
              Dismiss / બંધ કરો
            </button>
          </AlertDescription>
        </Alert>
      )}

      {!editing ? (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">Full name / પૂરું નામ</dt>
              <dd className="text-sm text-foreground break-words">{profile?.fullName || initialData.name || "Not added"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">Date of birth / જન્મ તારીખ</dt>
              <dd className="text-sm text-foreground">
                {formatDob(profile?.dateOfBirth ?? null)}
                {age !== null ? <span className="text-muted-foreground"> ({age} years / વર્ષ)</span> : null}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">Gender / લિંગ</dt>
              <dd className="text-sm text-foreground">{profile?.gender || "Not specified / નોંધેલ નથી"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">Reservation category / અનામત વર્ગ</dt>
              <dd className="text-sm text-foreground">{profile?.reservationCategory || "General"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">Gujarat domicile / ગુજરાત વસવાટ</dt>
              <dd className="text-sm text-foreground">{profile?.gujaratDomicile ? "Yes / હા" : "No / ના"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">Preferred language / પસંદગીની ભાષા</dt>
              <dd className="text-sm text-foreground break-words">{profile?.languages || "Not added / ઉમેરેલ નથી"}</dd>
            </div>
          </dl>
          <div>
            <button
              type="button"
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => { setForm(profileToForm(profile, initialData.name)); setEditing(true); setSaveState({ kind: "idle" }); }}
            >
              Edit profile / પ્રોફાઇલ સંપાદિત કરો
            </button>
          </div>
        </div>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={handleSaveProfile} noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="fullName" en="Full name" gu="પૂરું નામ" />
              <TextInput id="fullName" name="fullName" required minLength={2} maxLength={120} value={form.fullName} onChange={(e) => setForm((s) => ({ ...s, fullName: e.target.value }))} autoComplete="name" />
            </div>
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="dateOfBirth" en="Date of birth" gu="જન્મ તારીખ" />
              <TextInput id="dateOfBirth" name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={(e) => setForm((s) => ({ ...s, dateOfBirth: e.target.value }))} />
              <p className="text-xs text-muted-foreground">
                {formAge !== null ? `Calculated age: ${formAge} years / ગણાયેલ વય: ${formAge} વર્ષ` : "Age is calculated from DOB. / જન્મ તારીખ પરથી વય ગણાય છે."}
              </p>
            </div>
            <ChoiceGroup
              name="gender"
              legend={<><span>Gender (optional)</span><span className="text-xs font-normal text-muted-foreground">લિંગ (વૈકલ્પિક)</span></>}
              options={GENDER_OPTIONS.map((g) => ({ value: g.value, label: g.label }))}
              value={form.gender}
              onChange={(value) => setForm((s) => ({ ...s, gender: value as FormState["gender"] }))}
            />
            <ChoiceGroup
              name="reservationCategory"
              legend={<><span>Reservation category</span><span className="text-xs font-normal text-muted-foreground">અનામત વર્ગ</span></>}
              options={CATEGORY_OPTIONS.map((c) => ({ value: c, label: c }))}
              value={form.reservationCategory}
              onChange={(value) => setForm((s) => ({ ...s, reservationCategory: value as FormState["reservationCategory"] }))}
            />
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="languages" en="Preferred language" gu="પસંદગીની ભાષા" />
              <TextInput id="languages" name="languages" value={form.languages} onChange={(e) => setForm((s) => ({ ...s, languages: e.target.value }))} placeholder="e.g. Gujarati, English" maxLength={200} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="flex flex-col gap-0.5 text-sm font-medium text-foreground">
                <span>Gujarat domicile</span>
                <span className="text-xs font-normal text-muted-foreground">ગુજરાત વસવાટ</span>
              </span>
              <label className="inline-flex min-h-11 items-center gap-3 text-sm text-foreground">
                <input type="checkbox" checked={form.gujaratDomicile} onChange={(e) => setForm((s) => ({ ...s, gujaratDomicile: e.target.checked }))} className="size-4 rounded border-input" />
                <span>I am a Gujarat domicile / હું ગુજરાતનો વસવાટી છું</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-medium text-foreground">Educational details / શૈક્ષણિક વિગતો</p>
              <p className="text-xs text-muted-foreground">Highest qualification is used for eligibility checks. / ઉચ્ચતમ લાયકાત પાત્રતા તપાસ માટે વપરાય છે.</p>
            </div>
            {form.educations.map((ed, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-2">
                <ChoiceGroup
                  name={`edu-level-${idx}`}
                  legend={<><span>Qualification level</span><span className="text-xs font-normal text-muted-foreground">લાયકાત સ્તર</span></>}
                  options={[
                    { value: "", label: "Not specified / નોંધેલ નથી" },
                    { value: "10th", label: "10th / ધોરણ 10" },
                    { value: "12th", label: "12th / ધોરણ 12" },
                    { value: "graduate", label: "Graduate / સ્નાતક" },
                    { value: "postgraduate", label: "Postgraduate / અનુસ્નાતક" },
                  ]}
                  value={ed.level}
                  onChange={(value) => setForm((s) => { const next = [...s.educations]; next[idx] = { ...next[idx], level: value }; return { ...s, educations: next }; })}
                />
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor={`edu-degree-${idx}`} en="Degree / certificate" gu="ડિગ્રી / પ્રમાણપત્ર" />
                  <TextInput id={`edu-degree-${idx}`} value={ed.degree} onChange={(e) => setForm((s) => { const next = [...s.educations]; next[idx] = { ...next[idx], degree: e.target.value }; return { ...s, educations: next }; })} required maxLength={120} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor={`edu-spec-${idx}`} en="Specialization (optional)" gu="વિશેષતા (વૈકલ્પિક)" />
                  <TextInput id={`edu-spec-${idx}`} value={ed.specialization} onChange={(e) => setForm((s) => { const next = [...s.educations]; next[idx] = { ...next[idx], specialization: e.target.value }; return { ...s, educations: next }; })} maxLength={120} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor={`edu-year-${idx}`} en="Passing year (optional)" gu="ઉત્તીર્ણ વર્ષ (વૈકલ્પિક)" />
                  <TextInput id={`edu-year-${idx}`} value={ed.passingYear} onChange={(e) => setForm((s) => { const next = [...s.educations]; next[idx] = { ...next[idx], passingYear: e.target.value }; return { ...s, educations: next }; })} inputMode="numeric" placeholder="YYYY" maxLength={4} />
                </div>
                {form.educations.length > 1 && (
                  <div className="sm:col-span-2">
                    <button type="button" className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm text-foreground hover:bg-muted" onClick={() => setForm((s) => ({ ...s, educations: s.educations.filter((_, i) => i !== idx) }))}>
                      Remove education / દૂર કરો
                    </button>
                  </div>
                )}
              </div>
            ))}
            <div>
              <button type="button" className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted" onClick={() => setForm((s) => ({ ...s, educations: [...s.educations, { level: "", degree: "", specialization: "", passingYear: "" }] }))}>
                Add education / શિક્ષણ ઉમેરો
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-medium text-foreground">Recruitment preferences / ભરતી પસંદગીઓ</p>
              <p className="text-xs text-muted-foreground">Comma-separated values. / અલ્પવિરામથી અલગ મૂલ્યો.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="preferredAuthorities" en="Preferred boards / authorities" gu="પસંદગીના બોર્ડ / સત્તામંડળ" />
                <TextInput id="preferredAuthorities" value={form.preferredAuthorities.join(", ")} onChange={(e) => setForm((s) => ({ ...s, preferredAuthorities: e.target.value.split(",").map((v) => v.trim()).filter(Boolean) }))} placeholder="GPSC, GSSSB" />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="preferredLocations" en="Preferred locations" gu="પસંદગીના સ્થળો" />
                <TextInput id="preferredLocations" value={form.preferredLocations.join(", ")} onChange={(e) => setForm((s) => ({ ...s, preferredLocations: e.target.value.split(",").map((v) => v.trim()).filter(Boolean) }))} placeholder="Gandhinagar, Ahmedabad" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={saveState.kind === "saving"} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {saveState.kind === "saving" ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
              {saveState.kind === "saving" ? "Saving..." : "Save profile / સાચવો"}
            </button>
            <button type="button" className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => { setEditing(false); setForm(profileToForm(profile, initialData.name)); setSaveState({ kind: "idle" }); }}>
              Cancel / રદ કરો
            </button>
          </div>
        </form>
      )}
    </SectionPanel>
  );

  const educationSection = (
    <SectionPanel
      title="Educational & work details / શૈક્ષણિક અને કામની વિગતો"
      description="Your saved qualifications and experience. / તમારી સાચવેલી લાયકાત અને અનુભવ."
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">Education / શિક્ષણ</p>
          {profile?.educations?.length ? (
            <ul className="flex flex-col gap-2">
              {profile.educations.map((ed) => (
                <li key={ed.id} className="text-sm text-foreground">
                  <span className="font-medium">{ed.level}</span> — {ed.degree}
                  {ed.specialization ? <span className="text-muted-foreground"> ({ed.specialization})</span> : null}
                  {ed.passingYear ? <span className="text-muted-foreground"> · {ed.passingYear}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No education added yet. / હજુ શિક્ષણ ઉમેરેલ નથી.</p>
          )}
        </div>
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted-foreground">Work experience / કામનો અનુભવ</p>
          {profile?.workExperiences?.length ? (
            <ul className="flex flex-col gap-2">
              {profile.workExperiences.map((w) => (
                <li key={w.id} className="text-sm text-foreground">
                  <span className="font-medium">{w.role}</span>
                  {w.organization ? <span className="text-muted-foreground"> · {w.organization}</span> : null}
                  {typeof w.years === "number" ? <span className="text-muted-foreground"> · {w.years} yrs</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No work experience added. / કામનો અનુભવ ઉમેરેલ નથી.</p>
          )}
        </div>
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted-foreground">Certifications / પ્રમાણપત્રો</p>
          {profile?.certifications?.length ? (
            <ul className="flex flex-col gap-2">
              {profile.certifications.map((c) => (
                <li key={c.id} className="text-sm text-foreground">
                  {c.name}
                  {c.issuer ? <span className="text-muted-foreground"> · {c.issuer}</span> : null}
                  {c.year ? <span className="text-muted-foreground"> · {c.year}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No certifications added. / પ્રમાણપત્રો ઉમેરેલ નથી.</p>
          )}
        </div>
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted-foreground">Computer / language skills / કોમ્પ્યુટર / ભાષા કૌશલ્ય</p>
          <p className="text-sm text-foreground break-words">{profile?.computerQualification || "Not added / ઉમેરેલ નથી"}</p>
          <p className="text-sm text-foreground break-words">{profile?.languages || "Not added / ઉમેરેલ નથી"}</p>
        </div>
      </div>
    </SectionPanel>
  );

  const eligibilitySection = (
    <SectionPanel
      title="Eligibility status / પાત્રતા સ્થિતિ"
      description="Informational match against verified recruitment rules. Always verify against the official notification. / ચકાસાયેલ ભરતી નિયમો સામે માહિતીરૂપ મેચ. સત્તાવાર સૂચના સામે હંમેશા ચકાસો."
    >
      <Alert variant="warning">
        <AlertTriangle className="size-4" />
        <AlertTitle>Informational only / માત્ર માહિતી માટે</AlertTitle>
        <AlertDescription>
          This is not a guarantee of eligibility. Final eligibility is decided by the recruiting authority as per the official notification.
          <span className="block mt-1">આ પાત્રતાની ગેરંટી નથી. અંતિમ પાત્રતા સત્તાવાર સૂચના મુજબ ભરતી સત્તામંડળ નક્કી કરે છે.</span>
        </AlertDescription>
      </Alert>

      {initialData.eligibility.length === 0 ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            No verified eligibility rules published yet. / હજુ કોઈ ચકાસાયેલ પાત્રતા નિયમો પ્રકાશિત થયા નથી.
          </p>
          <Link href="/jobs" className="inline-flex min-h-11 w-fit items-center rounded-md border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted">
            Browse recruitments / ભરતી જુઓ
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {initialData.eligibility.map((item) => (
            <li key={item.recruitmentId} className="flex flex-col gap-2 border-t border-border pt-4 first:border-t-0 first:pt-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <a href={`/jobs/${item.slug}`} className="text-sm font-medium text-foreground underline-offset-4 hover:underline break-words">
                    {item.title}
                  </a>
                  <p className="text-xs text-muted-foreground">{item.authority}{item.status ? ` · ${item.status}` : ""}</p>
                </div>
                <div className="shrink-0">
                  {item.evaluation ? statusBadge(item.evaluation.overallStatus) : <Badge variant="warning-light">Needs Verification / ચકાસણી જરૂરી</Badge>}
                </div>
              </div>
              {item.evaluation?.checks?.length ? (
                <ul className="flex flex-col gap-1">
                  {item.evaluation.checks.map((c, i) => (
                    <li key={`${item.recruitmentId}-${i}`} className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground/80">{c.criterion}:</span> {c.reason}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </SectionPanel>
  );

  const notificationsSection = (
    <SectionPanel
      title="Notification settings / સૂચના સેટિંગ્સ"
      description="Choose what ExamAhead should remind you about. / ExamAhead તમને શું યાદ અપાવે તે પસંદ કરો."
    >
      {prefsError && (
        <Alert variant="warning">
          <AlertTriangle className="size-4" />
          <AlertTitle>Preferences issue</AlertTitle>
          <AlertDescription className="flex flex-col gap-2">
            <span>{prefsError}</span>
            <button type="button" className="inline-flex min-h-11 items-center self-start rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted" onClick={() => void loadPrefs()}>
              Retry / ફરી પ્રયાસ કરો
            </button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-1" aria-busy={prefsLoading}>
        {PREF_LABELS.map((item) => (
          <div key={item.key} className="flex min-h-11 items-start justify-between gap-4 border-t border-border py-3 first:border-t-0 first:pt-0">
            <div className="min-w-0 flex-1">
              <p id={`pref-label-${item.key}`} className="text-sm font-medium text-foreground">
                {item.en} <span className="font-normal text-muted-foreground">/ {item.gu}</span>
              </p>
              <p id={`pref-hint-${item.key}`} className="text-xs text-muted-foreground">{item.hint}</p>
            </div>
            <div className="shrink-0 pt-0.5">
              <Switch
                checked={prefs?.[item.key] ?? true}
                disabled={prefsLoading || !prefs}
                onCheckedChange={(checked) => void updatePref(item.key, checked)}
                aria-label={item.en}
                aria-describedby={`pref-hint-${item.key}`}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <div className="flex items-center gap-2">
          <Bell className="size-4 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">Web Push / વેબ પુશ</p>
        </div>
        {!pushSupported ? (
          <p className="text-sm text-muted-foreground">Web Push is not supported in this browser. / આ બ્રાઉઝરમાં વેબ પુશ સપોર્ટેડ નથી.</p>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">
              Permission: <span className="text-foreground">{pushPermission}</span> · Subscription: <span className="text-foreground">{pushSubscribed ? "Active / સક્રિય" : "Not active / સક્રિય નથી"}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Manage push subscription from the notifications prompt or your browser settings. If a subscription exists on this device, you can unsubscribe it here.
              / બ્રાઉઝર સેટિંગ્સમાંથી પુશ સબ્સ્ક્રિપ્શન મેનેજ કરો. આ ડિવાઇસ પર સબ્સ્ક્રિપ્શન હોય તો અહીંથી અનસબ્સ્ક્રાઇબ કરી શકો છો.
            </p>
            <div>
              <button
                type="button"
                disabled={!pushSubscribed || pushBusy}
                onClick={() => void handleUnsubscribePush()}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
              >
                {pushBusy ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
                Unsubscribe this device / આ ડિવાઇસ અનસબ્સ્ક્રાઇબ કરો
              </button>
            </div>
          </div>
        )}
      </div>
    </SectionPanel>
  );

  const dataSection = (
    <SectionPanel
      title="Data & consent / ડેટા અને સંમતિ"
      description="Export, withdraw consent, or delete your account. / એક્સપોર્ટ કરો, સંમતિ પાછી ખેંચો, અથવા એકાઉન્ટ કાઢી નાખો."
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-foreground">Export your data / તમારો ડેટા એક્સપોર્ટ કરો</p>
          <p className="text-xs text-muted-foreground">Download a JSON copy of your personal data (DPDP Act Section 11). / તમારા વ્યક્તિગત ડેટાની JSON નકલ ડાઉનલોડ કરો.</p>
          <div>
            <button type="button" onClick={() => void handleExport()} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted">
              <Download className="size-4" aria-hidden="true" />
              Export data / ડેટા એક્સપોર્ટ
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-sm font-medium text-foreground">Withdraw consent / સંમતિ પાછી ખેંચો</p>
          <p className="text-xs text-muted-foreground">Clears saved profile details and returns you to onboarding. Your account remains. / સાચવેલી પ્રોફાઇલ વિગતો સાફ કરે છે અને ઓનબોર્ડિંગ પર લઈ જાય છે. તમારું એકાઉન્ટ રહેશે.</p>
          <div>
            <button type="button" disabled={consentBusy} onClick={() => void handleWithdrawConsent()} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-warning/40 bg-background px-3 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60">
              {consentBusy ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <ShieldAlert className="size-4" aria-hidden="true" />}
              Withdraw consent / સંમતિ પાછી ખેંચો
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-sm font-medium text-destructive-foreground">Delete account / એકાઉન્ટ કાઢી નાખો</p>
          <p className="text-xs text-muted-foreground">Permanently deletes your account and personal data. This cannot be undone. / તમારું એકાઉન્ટ અને વ્યક્તિગત ડેટા કાયમ માટે કાઢી નાખે છે. આ પાછું ફેરવી શકાતું નથી.</p>
          <div>
            <button type="button" disabled={deleteBusy} onClick={() => void handleDeleteAccount()} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-destructive/40 bg-background px-3 text-sm font-medium text-destructive-foreground hover:bg-destructive/5 disabled:opacity-60">
              {deleteBusy ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Trash2 className="size-4" aria-hidden="true" />}
              Delete account / એકાઉન્ટ કાઢી નાખો
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-sm font-medium text-foreground">Sign out / સાઇન આઉટ</p>
          <p className="text-xs text-muted-foreground">Sign out from this device. / આ ડિવાઇસમાંથી સાઇન આઉટ કરો.</p>
          <div>
            <button type="button" onClick={() => void signOut({ callbackUrl: "/login" })} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted">
              <LogOut className="size-4" aria-hidden="true" />
              Sign out / સાઇન આઉટ
            </button>
          </div>
        </div>
      </div>
    </SectionPanel>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <UserRound className="size-4" aria-hidden="true" />
          <span>{initialData.email ?? "Signed-in user"}</span>
        </p>
      </div>

      {mode === "full" ? (
        <>
          {personalSection}
          {educationSection}
          {eligibilitySection}
          {notificationsSection}
          {dataSection}
        </>
      ) : (
        <>
          {notificationsSection}
          <SectionPanel
            title="Profile summary / પ્રોફાઇલ સારાંશ"
            description="Quick view of your profile. Edit full details on the profile page. / તમારી પ્રોફાઇલનો ઝડપી દેખાવ. સંપૂર્ણ વિગતો પ્રોફાઇલ પેજ પર સંપાદિત કરો."
          >
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted-foreground">Name / નામ</dt>
                <dd className="text-sm text-foreground break-words">{profile?.fullName || initialData.name || "Not added"}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted-foreground">Category / વર્ગ</dt>
                <dd className="text-sm text-foreground">{profile?.reservationCategory || "General"}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted-foreground">Preferred language / ભાષા</dt>
                <dd className="text-sm text-foreground break-words">{profile?.languages || "Not added"}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted-foreground">Preferred boards / બોર્ડ</dt>
                <dd className="text-sm text-foreground break-words">{(profile?.user.preferences?.preferredAuthorities ?? []).join(", ") || "Not added"}</dd>
              </div>
            </dl>
            <div>
              <a href="/me/profile" className="inline-flex min-h-11 items-center rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted">
                Open full profile / સંપૂર્ણ પ્રોફાઇલ ખોલો
              </a>
            </div>
          </SectionPanel>
          {dataSection}
        </>
      )}
    </div>
  );
}
