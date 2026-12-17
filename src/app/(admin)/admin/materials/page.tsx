import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { AdminMaterialsModerationView } from "@/features/materials/components/admin-materials-moderation-view";
import { requireAdminUser } from "@/lib/dal";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";

export const metadata: Metadata = {
  title: "Materials Moderation (Admin)",
  robots: { index: false, follow: false },
};

async function AdminMaterialsContent() {
  await requireAdminUser("/admin/materials");
  const flags = getMaterialsFeatureFlags();
  return (
    <AdminMaterialsModerationView
      enabled={flags.enabled}
      uploadsEnabled={flags.uploadsEnabled}
      downloadsEnabled={flags.downloadsEnabled}
    />
  );
}

export default function AdminMaterialsPage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <AdminMaterialsContent />
    </React.Suspense>
  );
}
