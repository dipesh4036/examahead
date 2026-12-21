import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Document Checklist",
  robots: { index: false, follow: false },
};

async function DocumentsContent() {
  await requireOnboardedUser("/me/documents");
  return <main>Document Checklist</main>;
}

export default function DocumentsPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <DocumentsContent />
    </React.Suspense>
  );
}
