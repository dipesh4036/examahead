import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { MaterialsLibrary } from "@/features/materials/components/materials-library";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";
import { listMaterialsCatalogExams } from "@/server/repositories/materials-catalog";

export const metadata: Metadata = {
  title: "Study Materials",
  robots: { index: false, follow: false },
};

async function MaterialsLibraryLoader() {
  const flags = getMaterialsFeatureFlags();
  const exams = flags.enabled ? await listMaterialsCatalogExams() : [];
  return (
    <MaterialsLibrary
      enabled={flags.enabled}
      uploadsEnabled={flags.uploadsEnabled}
      downloadsEnabled={flags.downloadsEnabled}
      exams={exams}
    />
  );
}

export default function StudyMaterialsPage() {
  return (
    <ProtectedGate callbackPath="/preparation/materials">
      <React.Suspense fallback={<LoadingState />}>
        <MaterialsLibraryLoader />
      </React.Suspense>
    </ProtectedGate>
  );
}
