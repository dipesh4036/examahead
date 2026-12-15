import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { NotificationsView } from "@/features/workspace/components/notifications-view";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Account notification center synchronized with header alerts.",
};

export default function NotificationsPage() {
  return (
    <ProtectedGate callbackPath="/me/notifications">
      <React.Suspense fallback={<LoadingState />}>
        <NotificationsView />
      </React.Suspense>
    </ProtectedGate>
  );
}
