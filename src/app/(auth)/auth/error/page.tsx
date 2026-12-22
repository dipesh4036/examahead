import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

export const metadata: Metadata = {
  title: "Auth Error",
  robots: { index: false, follow: false },
};

async function AuthErrorContent() {
  return (
    <main>
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
        <Frame>
          <FrameHeader>
            <FrameTitle>Authentication Error</FrameTitle>
            <FrameDescription>
              We could not verify your sign-in session.
            </FrameDescription>
          </FrameHeader>
          <FramePanel className="space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Sign-in blocked or cancelled</AlertTitle>
              <AlertDescription>
                Your sign-in attempt could not be completed. If public
                registration is paused or your OAuth session expired, please try
                again or return to the public recruitment directory.
              </AlertDescription>
            </Alert>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Try Sign In Again
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/60"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Public Home</span>
              </Link>
            </div>
          </FramePanel>
        </Frame>
      </div>
    </main>
  );
}

export default function AuthErrorPage() {
  return (
    <React.Suspense
      fallback={
        <main className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center px-4 py-8">
          <div className="h-48 w-full animate-pulse rounded-lg border border-border bg-muted/40" />
        </main>
      }
    >
      <AuthErrorContent />
    </React.Suspense>
  );
}
