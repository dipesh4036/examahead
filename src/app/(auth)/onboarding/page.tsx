import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoadingState } from "@/components/shared/state-panels";
import { requireAuthenticatedUser } from "@/lib/dal";
import { OnboardingWizard } from "@/features/onboarding/components/onboarding-wizard";

export const metadata: Metadata = {
  title: "Onboarding",
  description: "Set up your ExamAhead aspirant profile and exam preferences.",
};

async function OnboardingContent() {
  const user = await requireAuthenticatedUser("/onboarding");

  if (user.onboardingCompleted) {
    redirect("/dashboard");
  }

  return (
    <OnboardingWizard
      initialName={user.name ?? ""}
      initialEmail={user.email ?? null}
    />
  );
}

export default function OnboardingPage() {
  return (
    <React.Suspense fallback={<LoadingState className="m-8" />}>
      <OnboardingContent />
    </React.Suspense>
  );
}
