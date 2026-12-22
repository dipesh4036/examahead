"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Download,
  Languages,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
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

export interface ProfileSettingsData {
  fullName: string;
  email: string | null;
  dateOfBirth: string;
  reservationCategory: "General" | "EWS" | "SEBC" | "SC" | "ST";
  gujaratDomicile: boolean;
  educationLevel: string;
  degree: string;
  computerQualification: string;
  languages: string;
}

export function ProfileSettingsClient({
  initialProfile,
  mode,
}: {
  initialProfile: ProfileSettingsData;
  mode: "profile" | "settings";
}) {
  const router = useRouter();
  const [lang, setLang] = React.useState<"en" | "gu">("en");
  const [fullName, setFullName] = React.useState(initialProfile.fullName);
  const [dateOfBirth, setDateOfBirth] = React.useState(initialProfile.dateOfBirth);
  const [reservationCategory, setReservationCategory] = React.useState(
    initialProfile.reservationCategory
  );
  const [gujaratDomicile, setGujaratDomicile] = React.useState(
    initialProfile.gujaratDomicile
  );
  const [educationLevel, setEducationLevel] = React.useState(
    initialProfile.educationLevel
  );
  const [degree, setDegree] = React.useState(initialProfile.degree);
  const [computerQualification, setComputerQualification] = React.useState(
    initialProfile.computerQualification
  );
  const [saving, setSaving] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [confirmWithdraw, setConfirmWithdraw] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          dateOfBirth,
          gender: "",
          reservationCategory,
          gujaratDomicile,
          educations: [
            {
              level: educationLevel || "Graduate",
              degree: degree.trim() || educationLevel || "Graduate",
              specialization: "",
              passingYear: "",
            },
          ],
          workExperiences: [],
          computerQualification: computerQualification.trim(),
          languages: initialProfile.languages || "Gujarati, English",
          certifications: [],
          preferredAuthorities: [],
          examCategories: [],
          jobClasses: [],
          preferredLocations: [],
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error ?? "Failed to update profile.");
        return;
      }
      setStatusMessage(
        lang === "gu" ? "પ્રોફાઇલ સફળતાપૂર્વક અપડેટ થઈ." : "Profile updated."
      );
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleExportData() {
    setBusyAction("export");
    setErrorMessage(null);
    try {
      const res = await fetch("/api/profile/export", { method: "GET" });
      if (!res.ok) {
        setErrorMessage("Unable to export personal data.");
        return;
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
      setStatusMessage(
        lang === "gu"
          ? "તમારો વ્યક્તિગત ડેટા JSON ફાઇલ તરીકે ડાઉનલોડ થયો."
          : "Personal data exported as JSON."
      );
    } catch {
      setErrorMessage("Failed to download personal data export.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleWithdrawConsent() {
    setBusyAction("withdraw");
    setErrorMessage(null);
    try {
      const res = await fetch("/api/profile/consent", { method: "POST" });
      if (!res.ok) {
        setErrorMessage("Failed to withdraw consent.");
        return;
      }
      setConfirmWithdraw(false);
      router.push("/onboarding");
      router.refresh();
    } catch {
      setErrorMessage("Network error while withdrawing consent.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeleteAccount() {
    setBusyAction("delete");
    setErrorMessage(null);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (!res.ok) {
        setErrorMessage("Failed to delete account.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting account.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Badge variant="primary-light">
            {mode === "settings" ? "Settings & Privacy" : "Candidate Profile"}
          </Badge>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {mode === "settings"
              ? lang === "gu"
                ? "સેટિંગ્સ અને ગોપનીયતા"
                : "Settings & Privacy Controls"
              : lang === "gu"
                ? "મારી પ્રોફાઇલ"
                : "Candidate Profile"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {initialProfile.email ?? "Signed-in account"} ·{" "}
            <Link href="/me/notifications" className="text-primary hover:underline">
              {lang === "gu" ? "નોટિફિકેશન પસંદગીઓ" : "Notification preferences"}
            </Link>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLang((prev) => (prev === "en" ? "gu" : "en"))}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted/60"
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          <span>{lang === "en" ? "ગુજરાતી" : "English"}</span>
        </button>
      </div>

      {statusMessage ? (
        <Alert variant="success">
          <AlertTitle>{statusMessage}</AlertTitle>
        </Alert>
      ) : null}

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Frame>
        <FrameHeader>
          <FrameTitle>
            {lang === "gu" ? "પાત્રતા પ્રોફાઇલ વિગતો" : "Eligibility Profile"}
          </FrameTitle>
          <FrameDescription>
            {lang === "gu"
              ? "વય મર્યાદા અને શૈક્ષણિક લાયકાત ચકાસવા માટે વપરાય છે."
              : "Used only for your personal recruitment eligibility matching."}
          </FrameDescription>
        </FrameHeader>
        <FramePanel>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="prof-name" className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "પૂરું નામ" : "Full name"}
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="prof-dob" className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "જન્મ તારીખ" : "Date of birth"}
                </label>
                <input
                  id="prof-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="prof-cat" className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "કેટેગરી" : "Category"}
                </label>
                <select
                  id="prof-cat"
                  value={reservationCategory}
                  onChange={(e) =>
                    setReservationCategory(
                      e.target.value as ProfileSettingsData["reservationCategory"]
                    )
                  }
                  className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
                >
                  {(["General", "EWS", "SEBC", "SC", "ST"] as const).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="prof-edu" className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "લાયકાત સ્તર" : "Education level"}
                </label>
                <input
                  id="prof-edu"
                  type="text"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="prof-deg" className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "ડિગ્રી / શાખા" : "Degree"}
                </label>
                <input
                  id="prof-deg"
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {lang === "gu" ? "ગુજરાત ડોમિસાઇલ" : "Gujarat domicile"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {lang === "gu"
                    ? "વય મર્યાદા અને કેટેગરી નિયમો માટે"
                    : "Applies Gujarat reservation & age relaxation rules"}
                </p>
              </div>
              <Switch
                checked={gujaratDomicile}
                onCheckedChange={(v) => setGujaratDomicile(Boolean(v))}
                aria-label="Gujarat domicile"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prof-ccc" className="text-sm font-medium text-foreground">
                {lang === "gu" ? "કમ્પ્યુટર લાયકાત" : "Computer qualification"}
              </label>
              <input
                id="prof-ccc"
                type="text"
                value={computerQualification}
                onChange={(e) => setComputerQualification(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {saving
                  ? lang === "gu"
                    ? "સાચવી રહ્યા છીએ..."
                    : "Saving..."
                  : lang === "gu"
                    ? "પ્રોફાઇલ સાચવો"
                    : "Save Profile"}
              </span>
            </button>
          </form>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-medium">DPDP Act, 2023</span>
          </div>
          <FrameTitle>
            {lang === "gu"
              ? "ડેટા નિકાસ અને ખાતાના નિયંત્રણો"
              : "Data Export, Consent & Account Deletion"}
          </FrameTitle>
          <FrameDescription>
            {lang === "gu"
              ? "તમે ગમે ત્યારે તમારો ડેટા ડાઉનલોડ કરી શકો છો, સંમતિ પાછી ખેંચી શકો છો અથવા ખાતું ડિલીટ કરી શકો છો."
              : "Download your stored personal data, withdraw eligibility consent, or permanently delete your account."}
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportData}
              disabled={busyAction !== null}
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/60"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>
                {lang === "gu" ? "મારો ડેટા નિકાસ કરો (JSON)" : "Export My Data (JSON)"}
              </span>
            </button>

            {!confirmWithdraw ? (
              <button
                type="button"
                onClick={() => setConfirmWithdraw(true)}
                disabled={busyAction !== null}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/60"
              >
                <span>
                  {lang === "gu" ? "સંમતિ પાછી ખેંચો" : "Withdraw Consent"}
                </span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleWithdrawConsent}
                  disabled={busyAction !== null}
                  className="inline-flex min-h-11 items-center rounded-md bg-amber-600 px-3 py-2 text-sm font-semibold text-white"
                >
                  Confirm Withdraw Consent
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWithdraw(false)}
                  className="inline-flex min-h-11 items-center rounded-md border border-border px-3 py-2 text-sm"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
              <div className="space-y-2">
                <p className="text-sm font-semibold text-foreground">
                  {lang === "gu" ? "ખાતું કાયમ માટે ડિલીટ કરો" : "Delete Account Permanently"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {lang === "gu"
                    ? "આ ક્રિયા તમારી સાચવેલી ભરતી, અરજી ટ્રેકર અને પ્રોફાઇલ કાયમ માટે દૂર કરશે."
                    : "Permanently deletes your profile, saved jobs, applications, and active sessions."}
                </p>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-md border border-destructive/40 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>{lang === "gu" ? "ખાતું ડિલીટ કરો" : "Delete Account"}</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDeleteAccount}
                      disabled={busyAction !== null}
                      className="inline-flex min-h-11 items-center rounded-md bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground"
                    >
                      Yes, Permanently Delete My Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="inline-flex min-h-11 items-center rounded-md border border-border bg-card px-3 py-2 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </FramePanel>
      </Frame>
    </div>
  );
}
