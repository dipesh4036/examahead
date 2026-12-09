import * as React from "react";
import { LoadingState } from "@/components/shared/state-panels";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";
import type { UpdateCategorySlug } from "@/features/updates/types";
import { listFrontendUpdates } from "@/server/repositories/recruitment-repository";

async function UpdatesFeedLoader({
  initialCategory,
}: {
  initialCategory: UpdateCategorySlug | "all";
}) {
  const updates = await listFrontendUpdates(initialCategory);
  return (
    <UpdatesFeedView initialCategory={initialCategory} initialUpdates={updates} />
  );
}

export function UpdatesFeedServer({
  initialCategory = "all",
}: {
  initialCategory?: UpdateCategorySlug | "all";
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <UpdatesFeedLoader initialCategory={initialCategory} />
    </React.Suspense>
  );
}
