import * as React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Data Health (Admin)",
  robots: { index: false, follow: false },
};

async function AdminDataHealthContent() {
  await requireAdminUser("/admin/data-health");
  return <main>Admin Data Health</main>;
}

export default function AdminDataHealthPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <AdminDataHealthContent />
    </React.Suspense>
  );
}
