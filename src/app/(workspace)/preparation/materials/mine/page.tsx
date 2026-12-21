import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "My Uploads",
  robots: { index: false, follow: false },
};

async function MyMaterialsContent() {
  await requireOnboardedUser("/preparation/materials/mine");
  return <main>My Uploads</main>;
}

export default function MyMaterialsPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <MyMaterialsContent />
    </React.Suspense>
  );
}
