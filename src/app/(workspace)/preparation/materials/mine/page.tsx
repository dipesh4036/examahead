import * as React from "react";
import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/dal";
import { getMaterialsFeatureFlags } from "@/server/materials/policy";
import { MyMaterialsClient } from "@/features/materials/components/my-materials-client";

export const metadata: Metadata = {
  title: "My Uploads",
  robots: { index: false, follow: false },
};

async function MyMaterialsContent() {
  await requireOnboardedUser("/preparation/materials/mine");
  const flags = getMaterialsFeatureFlags();

  return (
    <main className="min-h-screen bg-background text-foreground">
      <MyMaterialsClient flags={flags} />
    </main>
  );
}

export default function MyMaterialsPage() {
  return (
    <React.Suspense
      fallback={
        <main className="min-h-screen bg-background px-4 py-8">
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
            <div className="h-40 w-full animate-pulse rounded-xl bg-muted" />
            <div className="h-40 w-full animate-pulse rounded-xl bg-muted" />
          </div>
        </main>
      }
    >
      <MyMaterialsContent />
    </React.Suspense>
  );
}
