import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "Home",
  robots: { index: false, follow: false },
};

async function DashboardContent() {
  await requireOnboardedUser("/dashboard");
  return <main>Dashboard</main>;
}

export default function DashboardPage() {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <DashboardContent />
    </React.Suspense>
  );
}
