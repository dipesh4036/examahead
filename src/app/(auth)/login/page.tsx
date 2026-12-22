import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { LoginForm } from "@/features/auth/components/login-form";
import { getAuthErrorCopy } from "@/features/auth/error-messages";
import { isGoogleOAuthConfigured } from "@/lib/env";
import { sanitizeCallbackUrl } from "@/lib/security";

export const metadata: Metadata = {
  title: "Sign In / સાઇન ઇન",
  robots: { index: false, follow: false },
};

function LoginLoading() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4" aria-busy="true" aria-label="Loading sign in">
      <Frame>
        <FrameHeader>
          <div aria-hidden="true" className="animate-pulse rounded-md bg-muted h-6 w-40" />
          <div aria-hidden="true" className="animate-pulse rounded-md bg-muted h-4 w-full max-w-md" />
        </FrameHeader>
        <FramePanel className="flex flex-col gap-4">
          <div aria-hidden="true" className="animate-pulse rounded-md bg-muted h-11 w-full" />
          <div aria-hidden="true" className="animate-pulse rounded-md bg-muted h-6 w-full max-w-xs" />
        </FramePanel>
      </Frame>
    </main>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawCallbackUrl =
    typeof sp.callbackUrl === "string" ? sp.callbackUrl : undefined;
  const callbackUrl = sanitizeCallbackUrl(rawCallbackUrl, "/dashboard");
  const rawError = typeof sp.error === "string" ? sp.error : undefined;
  const isExpired = sp.expired === "1" || sp.expired === "true";
  const notice = isExpired
    ? getAuthErrorCopy("expired")
    : rawError
      ? getAuthErrorCopy(rawError)
      : null;
  const googleConfigured = isGoogleOAuthConfigured();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4">
      {notice ? (
        <Alert variant={notice.variant}>
          <AlertTitle className="line-clamp-none">
            {notice.title} / {notice.titleGu}
          </AlertTitle>
          <AlertDescription>
            {notice.description} / {notice.descriptionGu}
          </AlertDescription>
        </Alert>
      ) : null}

      <Frame>
        <FrameHeader>
          <FrameTitle>Sign in / સાઇન ઇન</FrameTitle>
          <FrameDescription>
            Save jobs, check eligibility, and manage your exam preferences.
            નોકરીઓ સાચવો, પાત્રતા તપાસો અને પરીક્ષાની પસંદગીઓ સંભાળો.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-4">
          <LoginForm callbackUrl={callbackUrl} googleConfigured={googleConfigured} />

          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <p className="type-meta text-muted-foreground">
              By continuing, you agree to our Terms &amp; Conditions and Privacy
              Policy. ચાલુ રાખીને તમે અમારા નિયમો અને ગોપનીયતા નીતિ સ્વીકારો છો.
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <Link
                href="/privacy-policy"
                className="inline-flex min-h-11 items-center type-meta font-medium text-primary underline underline-offset-4 hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Privacy Policy / ગોપનીયતા નીતિ
              </Link>
              <Link
                href="/terms-and-conditions"
                className="inline-flex min-h-11 items-center type-meta font-medium text-primary underline underline-offset-4 hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Terms &amp; Conditions / નિયમો અને શરતો
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center type-meta font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Browse without signing in / લોગઇન વગર જુઓ
              </Link>
            </div>
          </div>
        </FramePanel>
      </Frame>
    </main>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <React.Suspense fallback={<LoginLoading />}>
      <LoginContent searchParams={searchParams} />
    </React.Suspense>
  );
}
