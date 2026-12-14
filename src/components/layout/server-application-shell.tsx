import * as React from "react";
import { ApplicationShell } from "@/components/layout/application-shell";
import { GUEST_CAPABILITIES } from "@/components/layout/shell-capabilities-context";
import { getShellCapabilities } from "@/lib/dal";

async function ShellCapabilitiesLoader({
  children,
}: {
  children: React.ReactNode;
}) {
  const capabilities = await getShellCapabilities();
  return (
    <ApplicationShell capabilities={capabilities}>{children}</ApplicationShell>
  );
}

export function ServerApplicationShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <ApplicationShell capabilities={GUEST_CAPABILITIES}>
          {children}
        </ApplicationShell>
      }
    >
      <ShellCapabilitiesLoader>{children}</ShellCapabilitiesLoader>
    </React.Suspense>
  );
}
