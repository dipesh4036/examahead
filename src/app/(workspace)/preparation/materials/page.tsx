import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Study Materials",
  robots: { index: false, follow: false },
};

async function MaterialsContent() {
  await requireOnboardedUser("/preparation/materials");
  return <main>Study Materials</main>;
}

export default function StudyMaterialsPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <MaterialsContent />
    </React.Suspense>
  );
}
