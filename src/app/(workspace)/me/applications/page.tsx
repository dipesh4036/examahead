import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "My Applications",
  robots: { index: false, follow: false },
};

async function ApplicationsContent() {
  await requireOnboardedUser("/me/applications");
  return <main>My Applications</main>;
}

export default function ApplicationsPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <ApplicationsContent />
    </React.Suspense>
  );
}
