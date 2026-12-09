"use client";

import * as React from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { AlertTriangle, ArrowRight, Languages, Loader2, ShieldCheck } from "lucide-react";
import { ExamAheadLogo } from "@/components/brand/logo";
import { StepwellArchMotif } from "@/components/brand/stepwell-motif";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface LoginViewProps {
  callbackUrl: string;
  googleConfigured: boolean;
  databaseConfigured: boolean;
  errorCode?: string;
}

const COPY = {
  en: {
    headline: "Know what's next. Prepare better.",
    subcopy:
      "Sign in with Google to save Gujarat government recruitments, track application stages, and check informational eligibility.",
    googleBtn: "Continue with Google",
    signingIn: "Connecting to Google...",
    privacyTitle: "Privacy & Independence",
    privacyBody:
      "ExamAhead is an independent companion — not a government website. We use Google Sign-In only for account access and never ask for Aadhaar or document uploads.",
    publicBrowse: "Browse public jobs without signing in",
    langBtn: "ગુજરાતી",
  },
  gu: {
    headline: "આગળ શું છે તે જાણો. વધુ સારી તૈયારી કરો.",
    subcopy:
      "ગુજરાત સરકારી ભરતીઓ સાચવવા, અરજી ટ્રેક કરવા અને માહિતીપ્રદ પાત્રતા ચકાસવા Google વડે સાઇન ઇન કરો.",
    googleBtn: "Google વડે આગળ વધો",
    signingIn: "Google સાથે જોડાઈ રહ્યું છે...",
    privacyTitle: "ગોપનીયતા અને સ્વતંત્રતા",
    privacyBody:
      "ExamAhead સ્વતંત્ર પ્લેટફોર્મ છે — કોઈ સરકારી વેબસાઇટ નથી. અમે આધાર કે દસ્તાવેજ સ્કેન ક્યારેય માંગતા નથી.",
    publicBrowse: "સાઇન ઇન કર્યા વિના જાહેર ભરતીઓ જુઓ",
    langBtn: "English",
  },
} as const;

export function LoginView({
  callbackUrl,
  googleConfigured,
  databaseConfigured,
  errorCode,
}: LoginViewProps) {
  const [locale, setLocale] = React.useState<"en" | "gu">("en");
  const [loading, setLoading] = React.useState(false);
  const [clientError, setClientError] = React.useState<string | null>(null);

  const t = COPY[locale];
  const isReady = googleConfigured && databaseConfigured;

  const handleGoogleSignIn = async () => {
    setClientError(null);
    if (!isReady) {
      setClientError(
        "Google OAuth or Neon PostgreSQL environment variables are not configured in this environment yet."
      );
      return;
    }
    setLoading(true);
    try {
      await signIn("google", { callbackUrl });
    } catch {
      setClientError("Unable to start Google Sign-In. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div
      lang={locale}
      className="flex min-h-screen flex-col justify-between bg-background bg-architectural-grid p-4 md:p-8"
    >
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/jobs" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md">
          <ExamAheadLogo />
        </Link>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLocale((prev) => (prev === "en" ? "gu" : "en"))}
          >
            <Languages className="size-4" aria-hidden="true" />
            <span>{t.langBtn}</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto my-8 grid w-full max-w-5xl overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-12">
        {/* Left Editorial Forest Panel */}
        <div className="relative flex flex-col justify-between bg-[#263C30] p-6 text-[#F5F3E8] md:p-8 lg:col-span-6">
          <div className="flex flex-col gap-3">
            <Badge
              variant="outline"
              className="w-fit border-[#B59B62]/50 bg-[#B59B62]/15 text-[#E8D5A7]"
            >
              Gujarat Exam Companion
            </Badge>
            <h1 className="font-serif text-3xl leading-[1.12] font-normal tracking-[-0.02em] md:text-[42px]">
              {t.headline}
            </h1>
            <p className="max-w-[44ch] text-sm leading-relaxed text-[#D4D9CC]">
              {t.subcopy}
            </p>
          </div>

          <StepwellArchMotif className="mt-8 h-28 w-full opacity-55" />
        </div>

        {/* Right Authentication Panel */}
        <div className="flex flex-col justify-between gap-6 p-6 md:p-8 lg:col-span-6">
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                {locale === "gu" ? "સાઇન ઇન કરો" : "Sign in to ExamAhead"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {locale === "gu"
                  ? "પાસવર્ડ વગર સુરક્ષિત Google ઓથેન્ટિકેશન"
                  : "Passwordless Google authentication for your personal workspace."}
              </p>
            </div>

            {errorCode || clientError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-danger-foreground/25 bg-danger p-3 text-xs text-danger-foreground"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {clientError ??
                    `Authentication returned an error (${errorCode}). Please try again.`}
                </span>
              </div>
            ) : null}

            {!isReady ? (
              <div
                role="note"
                className="flex items-start gap-2.5 rounded-md border border-warning-foreground/25 bg-warning p-3 text-xs text-warning-foreground"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  Setup required: configure <code className="font-mono">DATABASE_URL</code>,{" "}
                  <code className="font-mono">AUTH_SECRET</code>,{" "}
                  <code className="font-mono">AUTH_GOOGLE_ID</code>, and{" "}
                  <code className="font-mono">AUTH_GOOGLE_SECRET</code> in{" "}
                  <code className="font-mono">.env.local</code> to enable live Google Sign-In.
                </span>
              </div>
            ) : null}

            <Button
              type="button"
              size="lg"
              variant="default"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full justify-center"
            >
              {loading ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <svg
                  className="size-4"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
                  />
                </svg>
              )}
              <span>{loading ? t.signingIn : t.googleBtn}</span>
            </Button>

            <div className="rounded-md border border-border-subtle bg-background p-3.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                <span>{t.privacyTitle}</span>
              </div>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {t.privacyBody}
              </p>
            </div>
          </div>

          <div className="border-t border-border-subtle pt-4">
            <Link
              href="/jobs"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brass-text hover:underline"
            >
              <span>{t.publicBrowse}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>ExamAhead — Independent Gujarat Exam Companion</span>
        <span className="font-mono">Phase 08 · Auth.js + Google OAuth</span>
      </footer>
    </div>
  );
}
