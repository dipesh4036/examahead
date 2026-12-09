import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoadingState } from "@/components/shared/state-panels";
import { getOptionalSessionUser } from "@/lib/dal";
import { isDatabaseConfigured, isGoogleOAuthConfigured } from "@/lib/env";
import { sanitizeCallbackUrl } from "@/lib/security";
import { LoginView } from "@/features/auth/components/login-view";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to ExamAhead with Google to access your personal workspace.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const callbackUrl = sanitizeCallbackUrl(params.callbackUrl, "/dashboard");
  const user = await getOptionalSessionUser();

  if (user) {
    redirect(user.onboardingCompleted ? callbackUrl : "/onboarding");
  }

  return (
    <LoginView
      callbackUrl={callbackUrl}
      googleConfigured={isGoogleOAuthConfigured()}
      databaseConfigured={isDatabaseConfigured()}
      errorCode={params.error}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  return (
    <React.Suspense fallback={<LoadingState className="m-8" />}>
      <LoginContent searchParams={searchParams} />
    </React.Suspense>
  );
}
