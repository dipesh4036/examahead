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
import { getAuthErrorCopy } from "@/features/auth/error-messages";

export const metadata: Metadata = {
  title: "Authentication Error / પ્રમાણીકરણ ભૂલ",
  robots: { index: false, follow: false },
};

function AuthErrorLoading() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4" aria-busy="true" aria-label="Loading sign in error">
      <Frame>
        <FrameHeader>
          <div aria-hidden="true" className="animate-pulse rounded-md bg-muted h-6 w-56" />
          <div aria-hidden="true" className="animate-pulse rounded-md bg-muted h-4 w-full max-w-md" />
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3">
          <div aria-hidden="true" className="animate-pulse rounded-md bg-muted h-11 w-full max-w-64" />
        </FramePanel>
      </Frame>
    </main>
  );
}

async function AuthErrorContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawError = typeof sp.error === "string" ? sp.error : undefined;
  const copy = getAuthErrorCopy(rawError);

  return (
    <main>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
        <Alert variant={copy.variant}>
          <AlertTitle className="line-clamp-none">
            {copy.title} / {copy.titleGu}
          </AlertTitle>
          <AlertDescription>
            {copy.description} / {copy.descriptionGu}
          </AlertDescription>
        </Alert>

        <Frame>
          <FrameHeader>
            <FrameTitle>Sign-in help / સાઇન-ઇન મદદ</FrameTitle>
            <FrameDescription>
              Retry sign in, or continue browsing public recruitment information.
              ફરીથી સાઇન ઇન કરો, અથવા જાહેર ભરતીની માહિતી જોવાનું ચાલુ રાખો.
            </FrameDescription>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 type-body font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Retry sign in / ફરીથી પ્રયાસ કરો
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-primary-hover hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Browse public pages / જાહેર પૃષ્ઠો જુઓ
              </Link>
            </div>
            <p className="type-meta text-muted-foreground">
              Public browsing is always available without an account.
              ખાતું બનાવ્યા વગર જાહેર માહિતી હંમેશા જોઈ શકાય છે.
            </p>
          </FramePanel>
        </Frame>
      </div>
    </main>
  );
}

export default function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <React.Suspense fallback={<AuthErrorLoading />}>
      <AuthErrorContent searchParams={searchParams} />
    </React.Suspense>
  );
}
