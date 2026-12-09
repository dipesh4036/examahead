import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { DocumentsChecklistView } from "@/features/workspace/components/documents-checklist-view";

export const metadata: Metadata = {
  title: "Document Checklist",
  description: "Manual certificate readiness and expiry checklist (P1 preview).",
};

export default function DocumentsChecklistPage() {
  return (
    <ProtectedGate callbackPath="/me/documents">
      <DocumentsChecklistView />
    </ProtectedGate>
  );
}
