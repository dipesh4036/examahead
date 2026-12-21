import * as React from "react";
import { ApplicationShell } from "@/components/layout/application-shell";
import { GUEST_SHELL_CAPABILITIES } from "@/config/navigation";
import { getShellCapabilities } from "@/lib/dal";

async function ShellCapabilitiesLoader({
  children,
}: {
  children: React.ReactNode;
}) {
  const capabilities = await getShellCapabilities();
  const materialsEnabled = process.env.MATERIALS_ENABLED === "true";

  return (
    <ApplicationShell capabilities={{ ...capabilities, materialsEnabled }}>
      {children}
    </ApplicationShell>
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
        <ApplicationShell capabilities={GUEST_SHELL_CAPABILITIES}>
          {children}
        </ApplicationShell>
      }
    >
      <ShellCapabilitiesLoader>{children}</ShellCapabilitiesLoader>
    </React.Suspense>
  );
}
