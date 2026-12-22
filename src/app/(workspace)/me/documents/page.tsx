import * as React from "react";
import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/dal";
import { isDatabaseConfigured } from "@/lib/env";
import {
  DocumentsChecklistClient,
  type DocumentChecklistItemDto,
} from "@/features/workspace/components/documents-checklist-client";

export const metadata: Metadata = {
  title: "Document Checklist",
  robots: { index: false, follow: false },
};

async function DocumentsContent() {
  const user = await requireOnboardedUser("/me/documents");
  const rows = isDatabaseConfigured()
    ? await prisma.documentChecklist.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
        take: 100,
      })
    : [];

  const initialItems: DocumentChecklistItemDto[] = rows.map((row) => ({
    id: row.id,
    category: row.category,
    title: row.title,
    status:
      row.status === "ready" || row.status === "needs_renewal" || row.status === "missing"
        ? row.status
        : "missing",
    expiryDateIso: row.expiryDateIso,
    note: row.note ?? "",
  }));

  return (
    <PageContainer>
      <div className="py-6">
        <DocumentsChecklistClient initialItems={initialItems} />
      </div>
    </PageContainer>
  );
}

export default function DocumentsPage() {
  return (
    <React.Suspense
      fallback={
        <PageContainer>
          <div className="py-6">
            <div className="h-64 animate-pulse rounded-lg border border-border bg-muted/40" />
          </div>
        </PageContainer>
      }
    >
      <DocumentsContent />
    </React.Suspense>
  );
}
