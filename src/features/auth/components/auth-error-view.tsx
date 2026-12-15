"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, Languages } from "lucide-react";
import { ExamAheadLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { useUiPreferences } from "@/features/dashboard/context/ui-preferences-context";

const SAFE_ERROR_COPY = {
  Configuration: {
    labelEn: "Service Unavailable",
    labelGu: "સેવા ઉપલબ્ધ નથી",
    bodyEn:
      "Sign-in is temporarily unavailable due to a server configuration issue. You can continue browsing public recruitments.",
    bodyGu:
      "સર્વર ગોઠવણીની સમસ્યાને કારણે સાઇન-ઇન હાલમાં ઉપલબ્ધ નથી. તમે જાહેર ભરતીઓ જોઈ શકો છો.",
  },
  AccessDenied: {
    labelEn: "Access Not Granted",
    labelGu: "પ્રવેશ મંજૂર થયો નથી",
    bodyEn:
      "Access was denied or cancelled during Google Sign-In. You can retry signing in or continue browsing public listings.",
    bodyGu:
      "Google સાઇન-ઇન દરમિયાન પ્રવેશ નકારવામાં આવ્યો અથવા રદ કરવામાં આવ્યો. તમે ફરી પ્રયાસ કરી શકો છો અથવા જાહેર ભરતીઓ જોઈ શકો છો.",
  },
  Verification: {
    labelEn: "Verification Expired",
    labelGu: "ચકાસણી સમયસીમા સમાપ્ત",
    bodyEn:
      "The verification link has expired or was already used. Please start a fresh sign-in.",
    bodyGu:
      "ચકાસણી લિંકની સમયસીમા સમાપ્ત થઈ ગઈ છે અથવા તેનો ઉપયોગ થઈ ચૂક્યો છે. કૃપા કરીને ફરી સાઇન ઇન કરો.",
  },
  SessionRequired: {
    labelEn: "Session Expired",
    labelGu: "સત્ર સમાપ્ત થયું",
    bodyEn:
      "Your session has expired. Please sign in again to access your personal workspace.",
    bodyGu:
      "તમારું સત્ર સમાપ્ત થઈ ગયું છે. તમારા વ્યક્તિગત વર્કસ્પેસ માટે કૃપા કરીને ફરી સાઇન ઇન કરો.",
  },
  Default: {
    labelEn: "Sign-In Interrupted",
    labelGu: "સાઇન-ઇન અટકી ગયું",
    bodyEn:
      "An unexpected authentication issue occurred. Please retry signing in or browse public jobs.",
    bodyGu:
      "અણધારી ઓથેન્ટિકેશન સમસ્યા આવી છે. કૃપા કરીને ફરી સાઇન ઇન કરો અથવા જાહેર ભરતીઓ જુઓ.",
  },
} as const;

type SafeErrorKey = keyof typeof SAFE_ERROR_COPY;

export function AuthErrorView({ errorCategory }: { errorCategory: string }) {
  const { locale, toggleLocale } = useUiPreferences();
  const key: SafeErrorKey =
    errorCategory in SAFE_ERROR_COPY
      ? (errorCategory as SafeErrorKey)
      : "Default";
  const copy = SAFE_ERROR_COPY[key];

  return (
    <main
      lang={locale}
      className="flex min-h-dvh flex-col items-center justify-center bg-background bg-architectural-grid p-4"
    >
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/jobs"
              className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ExamAheadLogo />
            </Link>
            <div className="flex items-center gap-1.5">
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
          </div>

          <div className="mt-4 flex items-center gap-2 text-danger-foreground">
            <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
            <h1 className="text-lg font-semibold leading-snug">
              {locale === "gu" ? "સાઇન-ઇન સમસ્યા" : "Authentication Issue"}
            </h1>
          </div>
          <CardDescription>
            {locale === "gu" ? copy.labelGu : copy.labelEn}
          </CardDescription>
        </CardHeader>

        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          {locale === "gu" ? copy.bodyGu : copy.bodyEn}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4">
          <Link
            href="/jobs"
            className="inline-flex min-h-11 items-center rounded-md px-2 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
          >
            {locale === "gu" ? "જાહેર ભરતીઓ જુઓ" : "Browse Public Jobs"}
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99] sm:min-h-9"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{locale === "gu" ? "ફરી સાઇન ઇન કરો" : "Retry Sign In"}</span>
          </Link>
        </CardFooter>
      </Card>
    </main>
  );
}
