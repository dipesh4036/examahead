import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false, follow: false },
};

async function NotificationsContent() {
  await requireOnboardedUser("/me/notifications");
  return <main>Notifications</main>;
}

export default function NotificationsPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <NotificationsContent />
    </React.Suspense>
  );
}
