import { DashboardShell } from "@/features/dashboard/components/dashboard-view";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
