import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Saved Resources",
  robots: { index: false, follow: false },
};

async function SavedContent() {
  await requireOnboardedUser("/me/saved");
  return <main>Saved Resources</main>;
}

export default function SavedResourcesPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <SavedContent />
    </React.Suspense>
  );
}
