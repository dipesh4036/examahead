import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { DashboardContent } from "@/features/dashboard/components/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "ExamAhead aspirant dashboard for upcoming deadlines, eligibility overview, exam calendar, and Gujarat government recruitment updates.",
};

export default function DashboardPage() {
  return (
    <ProtectedGate callbackPath="/dashboard">
      <DashboardContent />
    </ProtectedGate>
  );
}
