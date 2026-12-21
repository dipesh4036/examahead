import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Share Study Material",
  robots: { index: false, follow: false },
};

async function MaterialUploadContent() {
  await requireOnboardedUser("/preparation/materials/upload");
  return <main>Share Study Material</main>;
}

export default function MaterialUploadPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <MaterialUploadContent />
    </React.Suspense>
  );
}
