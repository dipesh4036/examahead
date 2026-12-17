import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { MyMaterialsView } from "@/features/materials/components/my-materials-view";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";

export const metadata: Metadata = {
  title: "My Uploads",
  robots: { index: false, follow: false },
};

async function MyMaterialsLoader() {
  const flags = getMaterialsFeatureFlags();
  return (
    <MyMaterialsView
      enabled={flags.enabled}
      uploadsEnabled={flags.uploadsEnabled}
    />
  );
}

export default function MyMaterialsPage() {
  return (
    <ProtectedGate callbackPath="/preparation/materials/mine">
      <React.Suspense fallback={<LoadingState />}>
        <MyMaterialsLoader />
      </React.Suspense>
    </ProtectedGate>
  );
}
