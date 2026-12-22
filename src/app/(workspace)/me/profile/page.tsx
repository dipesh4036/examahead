import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";
import { getProfilePageData } from "@/features/profile/server";
import { ProfileWorkspace } from "@/features/profile/components/profile-workspace";
import { ProfileSkeleton } from "@/features/profile/components/profile-skeleton";

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false, follow: false },
};

async function ProfileContent() {
  const user = await requireOnboardedUser("/me/profile");
  const data = await getProfilePageData(user.id);
  return <ProfileWorkspace initialData={data} mode="full" />;
}

export default function ProfilePage() {
  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">Profile / પ્રોફાઇલ</h1>
        <p className="text-sm text-muted-foreground">
          Manage your personal details, eligibility preferences, and data controls.
          <span className="block">તમારી વ્યક્તિગત વિગતો, પાત્રતા પસંદગીઓ અને ડેટા નિયંત્રણો મેનેજ કરો.</span>
        </p>
      </div>
      <React.Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent />
      </React.Suspense>
    </main>
  );
}
