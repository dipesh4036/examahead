import * as React from "react";
import type { Metadata } from "next";
import { Frame, FramePanel } from "@/components/reui/frame";
import { AdminDashboardClient } from "@/features/admin/components/admin-dashboard-client";
import { requireAdminUser } from "@/lib/dal";
import { getAdminDashboardSnapshot } from "@/server/repositories/admin-repository";

export const metadata: Metadata = {
  title: "Admin & Data Health | ExamAhead",
  robots: { index: false, follow: false },
};

async function AdminDataHealthContent() {
  await requireAdminUser("/admin/data-health");
  const snapshot = await getAdminDashboardSnapshot();
  return <AdminDashboardClient initialSnapshot={snapshot} />;
}

function AdminDataHealthFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-3 py-4 sm:px-6 sm:py-6">
      <Frame spacing="sm">
        <FramePanel>
          <div className="flex flex-col gap-2 py-6" role="status" aria-live="polite">
            <div className="h-6 w-48 animate-pulse rounded bg-muted" />
            <div className="h-4 w-72 animate-pulse rounded bg-muted" />
          </div>
        </FramePanel>
      </Frame>
    </div>
  );
}

export default function AdminDataHealthPage() {
  return (
    <main className="min-w-0">
      <React.Suspense fallback={<AdminDataHealthFallback />}>
        <AdminDataHealthContent />
      </React.Suspense>
    </main>
  );
}
