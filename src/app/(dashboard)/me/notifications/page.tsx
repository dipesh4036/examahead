import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { NotificationsView } from "@/features/workspace/components/notifications-view";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Local workspace notification center synchronized with header alerts.",
};

export default function NotificationsPage() {
  return (
    <ProtectedGate callbackPath="/me/notifications">
      <NotificationsView />
    </ProtectedGate>
  );
}
