import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LogIn, ShieldCheck } from "lucide-react";
import { signIn } from "@/auth";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { getOptionalSessionUser } from "@/lib/dal";
import { isGoogleOAuthConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { sanitizeCallbackUrl } from "@/lib/security";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false, follow: false },
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const safeCallback = sanitizeCallbackUrl(sp.callbackUrl, "/dashboard");
  const user = await getOptionalSessionUser();

  if (user) {
    redirect(user.onboardingCompleted ? safeCallback : "/onboarding");
  }

  const googleConfigured = isGoogleOAuthConfigured();
  const registrationEnabled =
    getProductionFeatureControls().publicRegistrationEnabled;

  async function handleGoogleSignIn() {
    "use server";
    await signIn("google", { redirectTo: safeCallback });
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to ExamAhead / હોમ પર જાઓ</span>
      </Link>

      <Frame>
        <FrameHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="primary-light">ExamAhead</Badge>
            <Badge variant="outline">Google OAuth</Badge>
          </div>
          <FrameTitle>Sign in to ExamAhead</FrameTitle>
          <FrameDescription>
            Save Gujarat government recruitments, track application stages, and
            manage exam reminders. / ભરતીઓ સાચવો અને અરજી ટ્રેક કરો.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="space-y-4">
          {sp.error ? (
            <Alert variant="destructive">
              <AlertTitle>Sign-in could not be completed</AlertTitle>
              <AlertDescription>
                Authentication failed ({sp.error}). Please try again or contact
                support if the issue persists.
              </AlertDescription>
            </Alert>
          ) : null}

          {!registrationEnabled ? (
            <Alert variant="warning">
              <AlertTitle>Existing accounts only</AlertTitle>
              <AlertDescription>
                New public registration is currently paused. Existing registered
                users can continue signing in.
              </AlertDescription>
            </Alert>
          ) : null}

          {googleConfigured ? (
            <form action={handleGoogleSignIn}>
              <button
                type="submit"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Continue with Google / Google વડે સાઇન ઇન કરો</span>
              </button>
            </form>
          ) : (
            <Alert variant="warning">
              <AlertTitle>Google OAuth not configured</AlertTitle>
              <AlertDescription>
                Google sign-in is currently unavailable in this environment.
                Please try again later or browse public recruitments.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="min-w-0 break-words">
              ExamAhead is an independent educational information platform. It is
              not affiliated with, endorsed by, or operated by any government
              authority. By signing in, you agree to our{" "}
              <Link href="/privacy-policy" className="text-primary underline">
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link href="/terms-and-conditions" className="text-primary underline">
                Terms
              </Link>
              .
            </p>
          </div>
        </FramePanel>
      </Frame>
    </main>
  );
}

export default function LoginPage(props: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  return (
    <React.Suspense
      fallback={
        <main className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center px-4 py-8">
          <div className="h-64 w-full animate-pulse rounded-lg border border-border bg-muted/40" />
        </main>
      }
    >
      <LoginContent searchParams={props.searchParams} />
    </React.Suspense>
  );
}
