import * as React from "react";
import { LoadingState } from "@/components/shared/state-panels";
import type { RawSearchParams } from "@/features/jobs/query";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";
import {
  parseUpdateSearchParams,
  UPDATES_PAGE_SIZE,
} from "@/features/updates/query";
import type { UpdateCategorySlug } from "@/features/updates/types";
import { getOptionalSessionUser } from "@/lib/dal";
import { listFrontendUpdatesPaginated } from "@/server/repositories/recruitment-repository";

async function UpdatesFeedLoader({
  initialCategory,
  searchParams,
}: {
  initialCategory: UpdateCategorySlug | "all";
  searchParams?: Promise<RawSearchParams>;
}) {
  const sp = searchParams ? await searchParams : {};
  const filters = parseUpdateSearchParams(sp);
  const user = await getOptionalSessionUser();

  const res = await listFrontendUpdatesPaginated({
    category: initialCategory,
    filters,
    userId: user?.id ?? null,
    pageSize: UPDATES_PAGE_SIZE,
  });

  return (
    <UpdatesFeedView
      initialCategory={initialCategory}
      initialUpdates={res.items}
      serverTotal={res.total}
      serverPage={res.page}
      serverPageSize={res.pageSize}
      serverTotalPages={res.totalPages}
      requiresAuthForFilter={res.requiresAuthForFilter ?? null}
      isAuthenticated={Boolean(user)}
    />
  );
}

export function UpdatesFeedServer({
  initialCategory = "all",
  searchParams,
}: {
  initialCategory?: UpdateCategorySlug | "all";
  searchParams?: Promise<RawSearchParams>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <UpdatesFeedLoader
        initialCategory={initialCategory}
        searchParams={searchParams}
      />
    </React.Suspense>
  );
}
