import { DashboardShell } from "@/features/dashboard/components/dashboard-view";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
