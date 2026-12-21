import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false, follow: false },
};

async function ProfileContent() {
  await requireOnboardedUser("/me/profile");
  return <main>Profile</main>;
}

export default function ProfilePage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <ProfileContent />
    </React.Suspense>
  );
}
