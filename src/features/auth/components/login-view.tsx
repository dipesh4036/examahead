"use client";

import * as React from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import {
  AlertTriangle,
  ArrowRight,
  Languages,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { ExamAheadLogo } from "@/components/brand/logo";
import { StepwellArchMotif } from "@/components/brand/stepwell-motif";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { useUiPreferences } from "@/features/dashboard/context/ui-preferences-context";

interface LoginViewProps {
  callbackUrl: string;
  googleConfigured: boolean;
  databaseConfigured: boolean;
  errorCode?: string;
}

const SAFE_AUTH_ERRORS = {
  AccessDenied: {
    en: "Sign-in was cancelled or access was not granted. You can try again or browse public listings.",
    gu: "સાઇન-ઇન રદ કરવામાં આવ્યું અથવા પરવાનગી આપવામાં આવી નથી. તમે ફરી પ્રયાસ કરી શકો છો અથવા જાહેર ભરતીઓ જોઈ શકો છો.",
  },
  Configuration: {
    en: "Sign-in is temporarily unavailable due to a server configuration issue. You can still browse public recruitments.",
    gu: "સર્વર ગોઠવણીની સમસ્યાને કારણે સાઇન-ઇન હાલમાં ઉપલબ્ધ નથી. તમે જાહેર ભરતીઓ જોઈ શકો છો.",
  },
  Verification: {
    en: "Your sign-in verification link has expired or was already used. Please try again.",
    gu: "તમારી સાઇન-ઇન ચકાસણી લિંકની સમયસીમા સમાપ્ત થઈ ગઈ છે અથવા તેનો ઉપયોગ થઈ ચૂક્યો છે. કૃપા કરીને ફરી પ્રયાસ કરો.",
  },
  OAuthAccountNotLinked: {
    en: "This email is already associated with another sign-in record. Please contact support or try again.",
    gu: "આ ઇમેઇલ પહેલેથી અન્ય સાઇન-ઇન રેકોર્ડ સાથે જોડાયેલ છે. કૃપા કરીને ફરી પ્રયાસ કરો.",
  },
  SessionRequired: {
    en: "Your session has expired. Please sign in again to continue to your workspace.",
    gu: "તમારું સત્ર સમાપ્ત થઈ ગયું છે. આગળ વધવા માટે કૃપા કરીને ફરી સાઇન ઇન કરો.",
  },
  Default: {
    en: "We could not complete sign-in. Please try again in a moment.",
    gu: "સાઇન-ઇન પૂર્ણ થઈ શક્યું નથી. કૃપા કરીને થોડી વાર પછી ફરી પ્રયાસ કરો.",
  },
} as const;

function resolveSafeAuthError(
  code: string | undefined,
  locale: "en" | "gu"
): string | null {
  if (!code) return null;
  if (code in SAFE_AUTH_ERRORS) {
    return SAFE_AUTH_ERRORS[code as keyof typeof SAFE_AUTH_ERRORS][locale];
  }
  return SAFE_AUTH_ERRORS.Default[locale];
}

const COPY = {
  en: {
    headline: "Know what's next. Prepare better.",
    subcopy:
      "Sign in with Google to save Gujarat government recruitments, track application stages, and check informational eligibility.",
    signInHeading: "Sign in to ExamAhead",
    signInNote: "Passwordless Google authentication for your personal workspace.",
    googleBtn: "Continue with Google",
    signingIn: "Connecting to Google...",
    unavailableNotice:
      "Google Sign-In is temporarily unavailable in this environment. Public recruitment discovery remains open.",
    networkError:
      "Unable to reach Google Sign-In. Check your connection and try again.",
    privacyTitle: "Privacy and Independence",
    privacyBody:
      "ExamAhead is an independent companion, not a government website. We use Google Sign-In only for account access and never ask for Aadhaar or document uploads.",
    publicBrowse: "Browse public jobs without signing in",
    langBtn: "ગુજરાતી",
    footerNote: "ExamAhead: Independent Gujarat Exam Companion",
  },
  gu: {
    headline: "આગળ શું છે તે જાણો. વધુ સારી તૈયારી કરો.",
    subcopy:
      "ગુજરાત સરકારી ભરતીઓ સાચવવા, અરજી ટ્રેક કરવા અને માહિતીપ્રદ પાત્રતા ચકાસવા Google વડે સાઇન ઇન કરો.",
    signInHeading: "ExamAhead માં સાઇન ઇન કરો",
    signInNote: "તમારા વ્યક્તિગત વર્કસ્પેસ માટે પાસવર્ડ વગર સુરક્ષિત Google સાઇન-ઇન.",
    googleBtn: "Google વડે આગળ વધો",
    signingIn: "Google સાથે જોડાઈ રહ્યું છે...",
    unavailableNotice:
      "આ વાતાવરણમાં Google સાઇન-ઇન હાલમાં ઉપલબ્ધ નથી. તમે જાહેર ભરતીઓ જોઈ શકો છો.",
    networkError:
      "Google સાઇન-ઇન સાથે જોડાઈ શકાયું નથી. કનેક્શન તપાસીને ફરી પ્રયાસ કરો.",
    privacyTitle: "ગોપનીયતા અને સ્વતંત્રતા",
    privacyBody:
      "ExamAhead સ્વતંત્ર પ્લેટફોર્મ છે, કોઈ સરકારી વેબસાઇટ નથી. અમે આધાર કે દસ્તાવેજ સ્કેન ક્યારેય માંગતા નથી.",
    publicBrowse: "સાઇન ઇન કર્યા વિના જાહેર ભરતીઓ જુઓ",
    langBtn: "English",
    footerNote: "ExamAhead: સ્વતંત્ર ગુજરાત પરીક્ષા સાથી",
  },
} as const;

export function LoginView({
  callbackUrl,
  googleConfigured,
  databaseConfigured,
  errorCode,
}: LoginViewProps) {
  const { locale, toggleLocale } = useUiPreferences();
  const [loading, setLoading] = React.useState(false);
  const [clientError, setClientError] = React.useState<string | null>(null);

  const t = COPY[locale];
  const isReady = googleConfigured && databaseConfigured;
  const safeServerError = resolveSafeAuthError(errorCode, locale);
  const activeError = clientError ?? safeServerError;

  const handleGoogleSignIn = async () => {
    setClientError(null);
    if (!isReady || loading) return;
    setLoading(true);
    try {
      await signIn("google", { callbackUrl });
    } catch {
      setClientError(t.networkError);
      setLoading(false);
    }
  };

  return (
    <div
      lang={locale}
      className="flex min-h-dvh flex-col justify-between bg-background bg-architectural-grid p-4 md:p-8"
    >
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2">
        <Link
          href="/jobs"
          className="min-w-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ExamAheadLogo />
        </Link>
        <div className="flex shrink-0 items-center gap-2">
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
            <span>{t.langBtn}</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto my-6 grid w-full max-w-5xl overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-12">
        {/* Left Editorial Forest Panel */}
        <div className="relative flex flex-col justify-between bg-primary p-6 text-primary-foreground md:p-8 lg:col-span-6">
          <div className="flex flex-col gap-3">
            <h1 className="font-serif text-3xl leading-[1.12] font-normal tracking-[-0.02em] md:text-[40px]">
              {t.headline}
            </h1>
            <p className="max-w-[44ch] text-sm leading-relaxed text-primary-foreground/85">
              {t.subcopy}
            </p>
          </div>

          <StepwellArchMotif className="mt-8 h-24 w-full opacity-55" />
        </div>

        {/* Right Authentication Panel */}
        <div className="flex flex-col justify-between gap-6 p-6 md:p-8 lg:col-span-6">
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                {t.signInHeading}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {t.signInNote}
              </p>
            </div>

            {activeError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-danger-foreground/25 bg-danger p-3 text-xs text-danger-foreground"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{activeError}</span>
              </div>
            ) : null}

            {!isReady ? (
              <div
                role="note"
                className="flex items-start gap-2.5 rounded-md border border-warning-foreground/25 bg-warning p-3 text-xs text-warning-foreground"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{t.unavailableNotice}</span>
              </div>
            ) : null}

            <Button
              type="button"
              size="lg"
              variant="default"
              disabled={loading || !isReady}
              onClick={handleGoogleSignIn}
              className="min-h-11 w-full justify-center"
            >
              {loading ? (
                <Loader2
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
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
              className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-semibold text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
            >
              <span>{t.publicBrowse}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{t.footerNote}</span>
        <span>Gujarat Government Recruitment Tracker</span>
      </footer>
    </div>
  );
}
