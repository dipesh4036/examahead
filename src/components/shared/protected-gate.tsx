import * as React from "react";
import { LoadingState } from "@/components/shared/state-panels";
import { requireOnboardedUser } from "@/lib/dal";

async function ProtectedCheck({
  callbackPath,
  children,
}: {
  callbackPath: string;
  children: React.ReactNode;
}) {
  await requireOnboardedUser(callbackPath);
  return <>{children}</>;
}

/**
 * Server-side authorization gate wrapped in Suspense for Next.js 16 cacheComponents.
 */
export function ProtectedGate({
  callbackPath,
  children,
}: {
  callbackPath: string;
  children: React.ReactNode;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <ProtectedCheck callbackPath={callbackPath}>{children}</ProtectedCheck>
    </React.Suspense>
  );
}
