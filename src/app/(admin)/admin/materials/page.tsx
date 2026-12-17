import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { AdminMaterialsModerationView } from "@/features/materials/components/admin-materials-moderation-view";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/dal";
import { isDatabaseConfigured } from "@/lib/env";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";
import { getClamAvConfigFromEnv } from "@/server/materials/scanner/clamav";
import { resolveProductionStorage } from "@/server/materials/service";

export const metadata: Metadata = {
  title: "Materials Moderation (Admin)",
  robots: { index: false, follow: false },
};

async function AdminMaterialsContent() {
  await requireAdminUser("/admin/materials");
  const flags = getMaterialsFeatureFlags();
  const [scanBacklog, cleanupBacklog] = isDatabaseConfigured()
    ? await Promise.all([
        prisma.materialScanJob.count({
          where: { status: { in: ["PENDING", "CLAIMED"] } },
        }),
        prisma.materialCleanupJob.count({
          where: { status: { in: ["PENDING", "CLAIMED"] } },
        }),
      ])
    : [0, 0];

  let storageConfigured = false;
  try {
    storageConfigured = Boolean(resolveProductionStorage());
  } catch {
    storageConfigured = false;
  }

  return (
    <AdminMaterialsModerationView
      enabled={flags.enabled}
      uploadsEnabled={flags.uploadsEnabled}
      downloadsEnabled={flags.downloadsEnabled}
      health={{
        storageConfigured,
        scannerConfigured: Boolean(getClamAvConfigFromEnv()),
        scanBacklog,
        cleanupBacklog,
      }}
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
