import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { requireAdminUser } from "@/lib/dal";
import { DataHealthView } from "@/features/admin/components/data-health-view";
import { getDataHealthSnapshot } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Data Health (Admin)",
  robots: { index: false, follow: false },
};

async function AdminDataHealthContent() {
  await requireAdminUser("/admin/data-health");
  const snapshot = await getDataHealthSnapshot();
  return <DataHealthView snapshot={snapshot} />;
}

export default function AdminDataHealthPage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <AdminDataHealthContent />
    </React.Suspense>
  );
}
