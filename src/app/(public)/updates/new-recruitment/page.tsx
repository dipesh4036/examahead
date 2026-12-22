import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: "New Recruitment",
};

async function Gate(): Promise<React.ReactNode> {
  await requireAuthenticatedUser("/updates/new-recruitment");
  redirect("/updates?category=new_recruitment");
  return null;
}

export default function Page() {
  return (
    <React.Suspense fallback={<main className="p-6 text-sm text-muted-foreground">Loading...</main>}>
      <Gate />
    </React.Suspense>
  );
}
