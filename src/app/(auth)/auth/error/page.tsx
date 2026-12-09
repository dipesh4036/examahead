import * as React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { ExamAheadLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LoadingState } from "@/components/shared/state-panels";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Authentication Error",
};

const ERROR_MESSAGES: Record<string, string> = {
  Configuration:
    "Server authentication configuration is incomplete. Verify AUTH_SECRET, Google OAuth credentials, and DATABASE_URL.",
  AccessDenied:
    "Access was denied during Google Sign-In. You can retry or continue browsing public recruitment listings.",
  Verification: "The verification link has expired or has already been used.",
  Default: "An unexpected authentication error occurred. Please try signing in again.",
};

async function AuthErrorContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const code = params.error ?? "Default";
  const message = ERROR_MESSAGES[code] ?? ERROR_MESSAGES.Default;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background bg-architectural-grid p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <ExamAheadLogo />
            <ThemeToggle />
          </div>
          <div className="mt-4 flex items-center gap-2 text-danger-foreground">
            <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
            <CardTitle className="text-lg">Authentication Error</CardTitle>
          </div>
          <CardDescription>Error code: {code}</CardDescription>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          {message}
        </CardContent>
        <CardFooter className="justify-between border-t border-border-subtle pt-4">
          <Link
            href="/jobs"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Browse Public Jobs
          </Link>
          <Link
            href="/login"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Sign In</span>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <React.Suspense fallback={<LoadingState className="m-8" />}>
      <AuthErrorContent searchParams={searchParams} />
    </React.Suspense>
  );
}
