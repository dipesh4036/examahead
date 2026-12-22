import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getOptionalSessionUser } from "@/lib/dal";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { OnboardingForm } from "@/features/onboarding/components/onboarding-form";

export const metadata: Metadata = {
  title: "Onboarding",
  robots: { index: false, follow: false },
};

async function OnboardingContent() {
  const user = await getOptionalSessionUser();
  if (!user) {
    redirect("/login?callbackUrl=%2Fonboarding");
  }
  if (user.onboardingCompleted) {
    redirect("/dashboard");
  }

  return (
    <OnboardingForm
      defaultName={user.name ?? ""}
      userEmail={user.email}
      registrationEnabled={getProductionFeatureControls().publicRegistrationEnabled}
    />
  );
}

export default function OnboardingPage() {
  return (
    <React.Suspense
      fallback={
        <main className="mx-auto w-full max-w-2xl px-4 py-8">
          <div className="h-96 w-full animate-pulse rounded-lg border border-border bg-muted/40" />
        </main>
      }
    >
      <OnboardingContent />
    </React.Suspense>
  );
}
