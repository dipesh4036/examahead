import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { MaterialUploadForm } from "@/features/materials/components/material-upload-form";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";
import { listMaterialsCatalogExams } from "@/server/repositories/materials-catalog";

export const metadata: Metadata = {
  title: "Share Study Material",
  robots: { index: false, follow: false },
};

async function MaterialUploadLoader({
  searchParams,
}: {
  searchParams: Promise<{ examId?: string }>;
}) {
  const flags = getMaterialsFeatureFlags();
  const sp = await searchParams;
  const exams =
    flags.enabled && flags.uploadsEnabled
      ? await listMaterialsCatalogExams()
      : [];
  return (
    <MaterialUploadForm
      enabled={flags.enabled}
      uploadsEnabled={flags.uploadsEnabled}
      exams={exams}
      initialExamId={sp.examId ?? ""}
    />
  );
}

export default function MaterialUploadPage({
  searchParams,
}: {
  searchParams: Promise<{ examId?: string }>;
}) {
  return (
    <ProtectedGate callbackPath="/preparation/materials/upload">
      <React.Suspense fallback={<LoadingState />}>
        <MaterialUploadLoader searchParams={searchParams} />
      </React.Suspense>
    </ProtectedGate>
  );
}
