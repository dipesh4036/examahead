import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false },
};

async function SettingsContent() {
  await requireOnboardedUser("/settings");
  return <main>Settings</main>;
}

export default function SettingsPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <SettingsContent />
    </React.Suspense>
  );
}
