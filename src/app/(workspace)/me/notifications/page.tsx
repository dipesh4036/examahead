import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";
import { NotificationPreferencesClient } from "@/features/notifications/components/notification-preferences-client";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false, follow: false },
};

async function NotificationsContent() {
  await requireOnboardedUser("/me/notifications");
  return (
    <main className="w-full">
      <NotificationPreferencesClient />
    </main>
  );
}

export default function NotificationsPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <NotificationsContent />
    </React.Suspense>
  );
}
