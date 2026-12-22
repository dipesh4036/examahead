import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";
import { getProfilePageData } from "@/features/profile/server";
import { ProfileWorkspace } from "@/features/profile/components/profile-workspace";
import { ProfileSkeleton } from "@/features/profile/components/profile-skeleton";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false },
};

async function SettingsContent() {
  const user = await requireOnboardedUser("/settings");
  const data = await getProfilePageData(user.id);
  return <ProfileWorkspace initialData={data} mode="settings" />;
}

export default function SettingsPage() {
  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">Settings / સેટિંગ્સ</h1>
        <p className="text-sm text-muted-foreground">
          Notification, language, consent, and account controls.
          <span className="block">સૂચના, ભાષા, સંમતિ અને એકાઉન્ટ નિયંત્રણો.</span>
        </p>
      </div>
      <React.Suspense fallback={<ProfileSkeleton />}>
        <SettingsContent />
      </React.Suspense>
    </main>
  );
}
