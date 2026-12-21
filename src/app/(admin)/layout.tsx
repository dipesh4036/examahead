import { ServerApplicationShell } from "@/components/layout/server-application-shell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ServerApplicationShell>{children}</ServerApplicationShell>;
}
