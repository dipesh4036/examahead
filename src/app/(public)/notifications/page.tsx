import * as React from "react";
import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@/lib/dal";
import { NotificationPreferencesClient } from "@/features/notifications/components/notification-preferences-client";

export const metadata: Metadata = {
  title: "Notification Preferences — ExamAhead",
  description:
    "Manage Web Push notification preferences for Gujarat exam updates in English and Gujarati.",
};

async function NotificationsContent() {
  await requireAuthenticatedUser("/notifications");
  return <NotificationPreferencesClient />;
}

export default function PublicNotificationsPage() {
  return (
    <main className="w-full">
      <React.Suspense
        fallback={
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            <div className="h-9 w-64 rounded-md bg-muted" />
            <div className="h-64 w-full rounded-lg border border-border bg-card" />
          </div>
        }
      >
        <NotificationsContent />
      </React.Suspense>
    </main>
  );
}
