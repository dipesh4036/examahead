import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { DashboardPlaceholder } from "@/features/dashboard/components/dashboard-placeholder";
import { getOptionalSessionUser } from "@/lib/dal";
import { getDashboardHomeFeeds } from "@/server/repositories/dashboard-repository";

export const metadata: Metadata = {
  title: "Home",
  description:
    "ExamAhead student home for newest Gujarat government recruitments, closing deadlines, and latest exam updates.",
};

async function DashboardDataLoader() {
  const [user, feeds] = await Promise.all([
    getOptionalSessionUser(),
    getDashboardHomeFeeds(),
  ]);

  return (
    <DashboardPlaceholder
      initialData={{
        userName: user?.name ?? null,
        feeds,
      }}
    />
  );
}

export default function DashboardPage() {
  return (
    <ProtectedGate callbackPath="/dashboard">
      <React.Suspense fallback={<LoadingState />}>
        <DashboardDataLoader />
      </React.Suspense>
    </ProtectedGate>
  );
}
