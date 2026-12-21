import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getOptionalSessionUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Onboarding",
  robots: { index: false, follow: false },
};

async function OnboardingContent() {
  const user = await getOptionalSessionUser();
  if (!user) {
    redirect("/login?callbackUrl=%2Fonboarding");
  }
  return <main>Onboarding</main>;
}

export default function OnboardingPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <OnboardingContent />
    </React.Suspense>
  );
}
