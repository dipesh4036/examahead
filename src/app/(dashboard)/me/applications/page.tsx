import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { ApplicationsView } from "@/features/workspace/components/applications-view";

export const metadata: Metadata = {
  title: "My Applications",
  description: "Personal recruitment application tracker with table and Kanban views.",
};

export default function MyApplicationsPage() {
  return (
    <ProtectedGate callbackPath="/me/applications">
      <ApplicationsView />
    </ProtectedGate>
  );
}
