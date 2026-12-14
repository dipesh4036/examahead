import * as React from "react";
import { redirect } from "next/navigation";
import { LoadingState } from "@/components/shared/state-panels";
import { getOptionalSessionUser } from "@/lib/dal";

async function RootRedirect(): Promise<React.ReactNode> {
  const user = await getOptionalSessionUser();
  if (!user) {
    redirect("/jobs");
  }
  if (!user.onboardingCompleted) {
    redirect("/onboarding");
  }
  redirect("/dashboard");
}

/**
 * Temporary root entry point until the marketing landing page phase:
 * routes signed-out visitors to /jobs and authenticated users to /dashboard (or /onboarding).
 */
export default function HomePage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <RootRedirect />
    </React.Suspense>
  );
}
