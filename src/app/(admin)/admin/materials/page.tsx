import * as React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Materials Moderation (Admin)",
  robots: { index: false, follow: false },
};

async function AdminMaterialsContent() {
  await requireAdminUser("/admin/materials");
  return <main>Admin Materials Moderation</main>;
}

export default function AdminMaterialsPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <AdminMaterialsContent />
    </React.Suspense>
  );
}
