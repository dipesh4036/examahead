import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  Frame,
  FrameHeader,
  FramePanel,
} from "@/components/reui/frame";
import { getOptionalSessionUser } from "@/lib/dal";
import { sanitizeCallbackUrl } from "@/lib/security";
import { OnboardingForm } from "@/features/onboarding/components/onboarding-form";
import type { OnboardingLocale } from "@/features/onboarding/i18n";

export const metadata: Metadata = {
  title: "Onboarding",
  robots: { index: false, follow: false },
};

function LoadingBar({ className }: { className: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-muted ${className}`} />;
}

function OnboardingLoading() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4" aria-busy="true" aria-label="Loading onboarding form">
      <div className="flex flex-col gap-2">
        <LoadingBar className="h-4 w-24" />
        <LoadingBar className="h-8 w-64 max-w-full" />
        <LoadingBar className="h-4 w-full max-w-xl" />
      </div>
      <Frame>
        <FrameHeader>
          <LoadingBar className="h-5 w-40" />
          <LoadingBar className="h-4 w-full max-w-md" />
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3">
          <LoadingBar className="h-11 w-full" />
          <LoadingBar className="h-11 w-full" />
          <LoadingBar className="h-11 w-full" />
        </FramePanel>
      </Frame>
      <Frame>
        <FrameHeader>
          <LoadingBar className="h-5 w-32" />
          <LoadingBar className="h-4 w-full max-w-md" />
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3">
          <LoadingBar className="h-11 w-full" />
          <LoadingBar className="h-11 w-full" />
        </FramePanel>
      </Frame>
    </main>
  );
}

async function OnboardingContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getOptionalSessionUser();
  const resolved = await searchParams;
  const rawCallback =
    typeof resolved.callbackUrl === "string" ? resolved.callbackUrl : undefined;
  const callbackUrl = sanitizeCallbackUrl(rawCallback, "/dashboard");
  const editMode = resolved.edit === "1";

  if (!user) {
    redirect("/login?callbackUrl=%2Fonboarding");
  }

  if (user.onboardingCompleted && !editMode) {
    redirect(callbackUrl);
  }

  const initialLanguage: OnboardingLocale = "en";

  return (
    <main className="min-w-0">
      <OnboardingForm
        callbackUrl={callbackUrl}
        isEdit={editMode || user.onboardingCompleted}
        initialLanguage={initialLanguage}
      />
    </main>
  );
}

export default function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <React.Suspense fallback={<OnboardingLoading />}>
      <OnboardingContent searchParams={searchParams} />
    </React.Suspense>
  );
}
