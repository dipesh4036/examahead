import { DashboardShell } from "@/features/dashboard/components/dashboard-view";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
