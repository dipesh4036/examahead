import * as React from "react";
import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { getCurrentCandidateProfile, requireOnboardedUser } from "@/lib/dal";
import {
  ProfileSettingsClient,
  type ProfileSettingsData,
} from "@/features/workspace/components/profile-settings-client";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false },
};

async function SettingsContent() {
  const user = await requireOnboardedUser("/settings");
  const profile = await getCurrentCandidateProfile(user.id);
  const firstEdu = profile?.educations?.[0];
  const initialProfile: ProfileSettingsData = {
    fullName: user.name ?? "",
    email: user.email,
    dateOfBirth: profile?.dateOfBirth ?? "",
    reservationCategory:
      (profile?.reservationCategory as ProfileSettingsData["reservationCategory"]) ??
      "General",
    gujaratDomicile: profile?.gujaratDomicile ?? true,
    educationLevel: firstEdu?.level ?? "Graduate",
    degree: firstEdu?.degree ?? "",
    computerQualification: profile?.computerQualification ?? "",
    languages: profile?.languages ?? "Gujarati, English",
  };

  return (
    <PageContainer>
      <div className="py-6">
        <ProfileSettingsClient initialProfile={initialProfile} mode="settings" />
      </div>
    </PageContainer>
  );
}

export default function SettingsPage() {
  return (
    <React.Suspense
      fallback={
        <PageContainer>
          <div className="py-6">
            <div className="h-64 animate-pulse rounded-lg border border-border bg-muted/40" />
          </div>
        </PageContainer>
      }
    >
      <SettingsContent />
    </React.Suspense>
  );
}
