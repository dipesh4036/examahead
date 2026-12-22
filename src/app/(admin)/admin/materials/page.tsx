import * as React from "react";
import type { Metadata } from "next";
import {
  AdminMaterialsClient,
  type AdminMaterialItem,
  type AdminMaterialReportItem,
} from "@/features/admin/components/admin-materials-client";
import { requireAdminUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";

export const metadata: Metadata = {
  title: "Materials Moderation (Admin)",
  robots: { index: false, follow: false },
};

async function AdminMaterialsContent() {
  await requireAdminUser("/admin/materials");

  const flags = getMaterialsFeatureFlags();
  const dbConfigured = isDatabaseConfigured();

  let initialMaterials: AdminMaterialItem[] = [];
  let initialReports: AdminMaterialReportItem[] = [];

  if (dbConfigured) {
    const isMissingTable = (err: unknown) =>
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2021";

    const [materialRows, reportRows] = await Promise.all([
      prisma.communityMaterial
        .findMany({
          orderBy: [{ createdAt: "desc" }],
          take: 30,
          select: {
            publicId: true,
            examId: true,
            title: true,
            category: true,
            language: true,
            actualBytes: true,
            declaredBytes: true,
            status: true,
            scanVerdict: true,
            retentionState: true,
            moderationReasonCode: true,
            createdAt: true,
            accessExpiresAt: true,
            exam: { select: { title: true } },
            _count: { select: { reports: true } },
          },
        })
        .catch((err) => {
          if (isMissingTable(err)) return [];
          throw err;
        }),
      prisma.materialReport
        .findMany({
          orderBy: [{ createdAt: "desc" }],
          take: 30,
          select: {
            id: true,
            reason: true,
            note: true,
            status: true,
            createdAt: true,
            material: {
              select: {
                publicId: true,
                title: true,
                status: true,
              },
            },
          },
        })
        .catch((err) => {
          if (isMissingTable(err)) return [];
          throw err;
        }),
    ]);

    initialMaterials = materialRows.map((row) => ({
      id: row.publicId,
      examId: row.examId,
      examTitle: row.exam.title,
      title: row.title,
      category: row.category,
      language: row.language,
      byteSize: row.actualBytes ?? row.declaredBytes,
      status: row.status,
      scanVerdict: row.scanVerdict,
      retentionState: row.retentionState,
      moderationReasonCode: row.moderationReasonCode,
      createdAtIso: row.createdAt.toISOString(),
      accessExpiresAtIso: row.accessExpiresAt?.toISOString() ?? null,
      reportCount: row._count.reports,
    }));

    initialReports = reportRows.map((row) => ({
      id: row.id,
      materialPublicId: row.material.publicId,
      materialTitle: row.material.title,
      materialStatus: row.material.status,
      reason: row.reason,
      note: row.note,
      status: row.status,
      createdAtIso: row.createdAt.toISOString(),
    }));
  }

  return (
    <AdminMaterialsClient
      flags={flags}
      dbConfigured={dbConfigured}
      initialMaterials={initialMaterials}
      initialReports={initialReports}
    />
  );
}

export default function AdminMaterialsPage() {
  return (
    <React.Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl p-4 text-sm text-muted-foreground">
          Loading materials moderation...
        </main>
      }
    >
      <AdminMaterialsContent />
    </React.Suspense>
  );
}
