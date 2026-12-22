import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";
import { MaterialsLibraryClient } from "@/features/materials/components/materials-library-client";
import type { MaterialExamOption } from "@/features/materials/i18n";

export const metadata: Metadata = {
  title: "Study Materials",
  robots: { index: false, follow: false },
};

async function MaterialsContent() {
  await requireOnboardedUser("/preparation/materials");
  const flags = getMaterialsFeatureFlags();

  let exams: MaterialExamOption[] = [];
  if (isDatabaseConfigured()) {
    const rows = await prisma.exam.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        stages: {
          select: { id: true, name: true },
        },
      },
      orderBy: { title: "asc" },
      take: 100,
    });
    exams = rows.map((row) => ({
      id: row.id,
      title: row.title,
      stages: row.stages,
    }));
  }

  return <MaterialsLibraryClient flags={flags} exams={exams} />;
}

export default function StudyMaterialsPage() {
  return (
    <React.Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-3 py-6 text-sm text-muted-foreground sm:px-6">
          Loading study materials...
        </main>
      }
    >
      <MaterialsContent />
    </React.Suspense>
  );
}
