import type { Metadata } from "next";
import { ServerApplicationShell } from "@/components/layout/server-application-shell";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ServerApplicationShell>{children}</ServerApplicationShell>;
}
