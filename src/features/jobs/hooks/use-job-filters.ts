"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { EligibilityState } from "@/components/shared/status-badges";
import {
  DEFAULT_JOB_FILTERS,
  type DeadlineWindow,
  type JobFilterState,
  type JobSort,
  type JobTab,
  type SalaryBand,
} from "@/features/jobs/utils/filter-jobs";

export function useJobFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = React.useMemo<JobFilterState>(() => {
    const tabParam = searchParams.get("tab");
    const sortParam = searchParams.get("sort");
    const salaryParam = searchParams.get("salary");
    const deadlineParam = searchParams.get("deadline");
    const eligParam = searchParams.get("eligibility");
    const expParam = searchParams.get("exp");
    const viewParam = searchParams.get("view");
    const pageNum = Number(searchParams.get("page") ?? "1");

    return {
      q: searchParams.get("q") ?? "",
      tab: (["all", "eligible", "closing_soon", "upcoming", "closed"].includes(
        tabParam ?? ""
      )
        ? tabParam
        : "all") as JobTab,
      authority: searchParams.get("authority") ?? "all",
      qualification: searchParams.get("qual") ?? "all",
      department: searchParams.get("dept") ?? "all",
      jobClass: searchParams.get("class") ?? "all",
      employmentType: searchParams.get("emp") ?? "all",
      salaryBand: (["all", "under_30k", "30k_50k", "50k_plus"].includes(
        salaryParam ?? ""
      )
        ? salaryParam
        : "all") as SalaryBand,
      experience: (["all", "fresher", "experienced"].includes(expParam ?? "")
        ? expParam
        : "all") as "all" | "fresher" | "experienced",
      eligibility: (["all", "eligible", "not_eligible", "needs_verification"].includes(
        eligParam ?? ""
      )
        ? eligParam
        : "all") as EligibilityState | "all",
      deadlineWindow: (["all", "7_days", "30_days"].includes(
        deadlineParam ?? ""
      )
        ? deadlineParam
        : "all") as DeadlineWindow,
      savedOnly: searchParams.get("saved") === "1",
      sort: ([
        "latest",
        "closing_soon",
        "highest_salary",
        "most_vacancies",
        "eligibility",
      ].includes(sortParam ?? "")
        ? sortParam
        : "latest") as JobSort,
      view: viewParam === "grid" ? "grid" : "list",
      page: Number.isFinite(pageNum) && pageNum >= 1 ? pageNum : 1,
    };
  }, [searchParams]);

  const updateFilters = React.useCallback(
    (patch: Partial<JobFilterState>) => {
      const next: JobFilterState = {
        ...filters,
        ...patch,
        page: patch.page !== undefined ? patch.page : 1,
      };
      const params = new URLSearchParams();
      if (next.q) params.set("q", next.q);
      if (next.tab !== "all") params.set("tab", next.tab);
      if (next.authority !== "all") params.set("authority", next.authority);
      if (next.qualification !== "all") params.set("qual", next.qualification);
      if (next.department !== "all") params.set("dept", next.department);
      if (next.jobClass !== "all") params.set("class", next.jobClass);
      if (next.employmentType !== "all") params.set("emp", next.employmentType);
      if (next.salaryBand !== "all") params.set("salary", next.salaryBand);
      if (next.experience !== "all") params.set("exp", next.experience);
      if (next.eligibility !== "all") params.set("eligibility", next.eligibility);
      if (next.deadlineWindow !== "all")
        params.set("deadline", next.deadlineWindow);
      if (next.savedOnly) params.set("saved", "1");
      if (next.sort !== "latest") params.set("sort", next.sort);
      if (next.view !== "list") params.set("view", next.view);
      if (next.page > 1) params.set("page", String(next.page));

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [filters, pathname, router]
  );

  const resetFilters = React.useCallback(() => {
    router.replace(pathname, { scroll: false });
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
