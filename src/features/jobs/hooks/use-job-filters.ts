"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DEFAULT_JOB_FILTERS,
  parseJobSearchParams,
  serializeJobSearchParams,
  type JobFilterState,
} from "@/features/jobs/query";

export function useJobFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = React.useMemo<JobFilterState>(
    () => parseJobSearchParams(searchParams),
    [searchParams],
  );

  const updateFilters = React.useCallback(
    (
      patch: Partial<JobFilterState>,
      options?: { replace?: boolean },
    ) => {
      const onlyViewChanged =
        Object.keys(patch).length === 1 && patch.view !== undefined;
      const next: JobFilterState = {
        ...filters,
        ...patch,
        page:
          patch.page !== undefined
            ? patch.page
            : onlyViewChanged
              ? filters.page
              : 1,
      };
      const params = serializeJobSearchParams(next);
      const qs = params.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      if (options?.replace || onlyViewChanged) {
        router.replace(target, { scroll: false });
      } else {
        router.push(target, { scroll: false });
      }
    },
    [filters, pathname, router],
  );

  const resetFilters = React.useCallback(() => {
    router.push(pathname, { scroll: false });
  }, [pathname, router]);

  return {
    filters,
    updateFilters,
    resetFilters,
    hasActiveFilters:
      filters.q !== "" ||
      filters.tab !== DEFAULT_JOB_FILTERS.tab ||
      filters.authority !== "all" ||
      filters.qualification !== "all" ||
      filters.department !== "all" ||
      filters.jobClass !== "all" ||
      filters.employmentType !== "all" ||
      filters.salaryBand !== "all" ||
      filters.experience !== "all" ||
      filters.eligibility !== "all" ||
      filters.deadlineWindow !== "all" ||
      filters.savedOnly,
  };
}
