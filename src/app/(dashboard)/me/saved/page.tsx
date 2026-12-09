import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { SavedResourcesView } from "@/features/workspace/components/saved-resources-view";

export const metadata: Metadata = {
  title: "Saved Resources",
  description: "Saved jobs, tracked exams, updates, syllabi, and previous question papers.",
};

export default function SavedResourcesPage() {
  return (
    <ProtectedGate callbackPath="/me/saved">
      <SavedResourcesView />
    </ProtectedGate>
  );
}
