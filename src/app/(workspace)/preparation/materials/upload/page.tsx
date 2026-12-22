import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";
import type { MaterialExamOption } from "@/features/materials/i18n";
import { MaterialUploadClient } from "@/features/materials/components/material-upload-client";

export const metadata: Metadata = {
  title: "Share Study Material",
  robots: { index: false, follow: false },
};

async function MaterialUploadContent() {
  await requireOnboardedUser("/preparation/materials/upload");
  const flags = getMaterialsFeatureFlags();

  let exams: MaterialExamOption[] = [];
  if (isDatabaseConfigured()) {
    try {
      exams = await prisma.exam.findMany({
        select: {
          id: true,
          title: true,
          stages: { select: { id: true, name: true } },
        },
        orderBy: { title: "asc" },
        take: 100,
      });
    } catch {
      exams = [];
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <MaterialUploadClient flags={flags} exams={exams} />
    </main>
  );
}

export default function MaterialUploadPage() {
  return (
    <React.Suspense
      fallback={
        <main className="min-h-screen bg-background px-4 py-8">
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="h-8 w-56 animate-pulse rounded-md bg-muted" />
            <div className="h-96 w-full animate-pulse rounded-xl bg-muted" />
          </div>
        </main>
      }
    >
      <MaterialUploadContent />
    </React.Suspense>
  );
}
