import type { EligibilityState } from "@/components/shared/status-badges";
import {
  DEFAULT_JOB_FILTERS,
  type DeadlineWindow,
  type ExperienceFilter,
  type JobFilterState,
  type JobSort,
  type JobTab,
  type JobViewMode,
  type SalaryBand,
} from "@/features/jobs/query";
import type {
  EmploymentType,
  JobClass,
  Recruitment,
} from "@/features/jobs/types";

export {
  DEFAULT_JOB_FILTERS,
  type DeadlineWindow,
  type ExperienceFilter,
  type JobFilterState,
  type JobSort,
  type JobTab,
  type JobViewMode,
  type SalaryBand,
};

const ELIGIBILITY_RANK: Record<EligibilityState, number> = {
  eligible: 0,
  needs_verification: 1,
  not_eligible: 2,
};

export function isClosingSoonJob(job: Recruitment): boolean {
  if (
    job.status === "closed" ||
    job.status === "cancelled" ||
    job.status === "postponed" ||
    job.status === "upcoming"
  ) {
    return false;
  }
  const days = job.dates.daysRemaining;
  if (days === null || days < 0) return false;
  return job.status === "closing_soon" || days <= 7;
}

export function filterAndSortJobs(
  jobs: Recruitment[],
  filters: JobFilterState,
  bookmarkedIds: string[],
): Recruitment[] {
  const query = filters.q.trim().toLowerCase();

  const filtered = jobs.filter((job) => {
    if (query) {
      const haystack = [
        job.title,
        job.titleGu,
        job.authority,
        job.authorityShort,
        job.adNumber,
        job.qualificationShort,
        job.department,
        job.departmentGu,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (
      filters.tab === "eligible" &&
      job.eligibility.overallStatus !== "eligible"
    ) {
      return false;
    }
    if (filters.tab === "closing_soon" && !isClosingSoonJob(job)) {
      return false;
    }
    if (filters.tab === "upcoming" && job.status !== "upcoming") {
      return false;
    }
    if (filters.tab === "closed" && job.status !== "closed") {
      return false;
    }

    if (filters.authority !== "all" && job.authorityShort !== filters.authority) {
      return false;
    }
    if (
      filters.qualification !== "all" &&
      job.qualificationCategory !== filters.qualification
    ) {
      return false;
    }
    if (
      filters.department !== "all" &&
      !job.department.toLowerCase().includes(filters.department.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.jobClass !== "all" &&
      job.jobClass !== (Number(filters.jobClass) as JobClass)
    ) {
      return false;
    }
    if (
      filters.employmentType !== "all" &&
      job.employmentType !== (filters.employmentType as EmploymentType)
    ) {
      return false;
    }

    if (filters.salaryBand === "under_30k") {
      if (
        job.salary.monthlyNumericMin === null ||
        job.salary.monthlyNumericMin >= 30000
      ) {
        return false;
      }
    }
    if (filters.salaryBand === "30k_50k") {
      if (
        job.salary.monthlyNumericMin === null ||
        job.salary.monthlyNumericMin < 30000 ||
        job.salary.monthlyNumericMin >= 50000
      ) {
        return false;
      }
    }
    if (filters.salaryBand === "50k_plus") {
      if (
        job.salary.monthlyNumericMin === null ||
        job.salary.monthlyNumericMin < 50000
      ) {
        return false;
      }
    }

    if (filters.experience === "fresher" && job.experienceRequiredFlag) {
      return false;
    }
    if (filters.experience === "experienced" && !job.experienceRequiredFlag) {
      return false;
    }

    if (
      filters.eligibility !== "all" &&
      job.eligibility.overallStatus !== filters.eligibility
    ) {
      return false;
    }

    if (filters.deadlineWindow === "7_days") {
      if (
        job.status === "closed" ||
        job.dates.daysRemaining === null ||
        job.dates.daysRemaining < 0 ||
        job.dates.daysRemaining > 7
      ) {
        return false;
      }
    }
    if (filters.deadlineWindow === "30_days") {
      if (
        job.status === "closed" ||
        job.dates.daysRemaining === null ||
        job.dates.daysRemaining < 0 ||
        job.dates.daysRemaining > 30
      ) {
        return false;
      }
    }

    if (filters.savedOnly && !bookmarkedIds.includes(job.id)) {
      return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (filters.sort) {
      case "closing_soon": {
        const da =
          a.status !== "closed" &&
          a.dates.daysRemaining !== null &&
          a.dates.daysRemaining >= 0
            ? a.dates.daysRemaining
            : Number.POSITIVE_INFINITY;
        const db =
          b.status !== "closed" &&
          b.dates.daysRemaining !== null &&
          b.dates.daysRemaining >= 0
            ? b.dates.daysRemaining
            : Number.POSITIVE_INFINITY;
        cmp = da - db;
        break;
      }
      case "highest_salary": {
        const sa = a.salary.monthlyNumericMin ?? -1;
        const sb = b.salary.monthlyNumericMin ?? -1;
        cmp = sb - sa;
        break;
      }
      case "most_vacancies": {
        const va = a.vacancies.total ?? -1;
        const vb = b.vacancies.total ?? -1;
        cmp = vb - va;
        break;
      }
      case "eligibility": {
        cmp =
          ELIGIBILITY_RANK[a.eligibility.overallStatus] -
          ELIGIBILITY_RANK[b.eligibility.overallStatus];
        if (cmp === 0) {
          cmp = b.publishedIso.localeCompare(a.publishedIso);
        }
        break;
      }
      case "latest":
      default: {
        cmp = b.publishedIso.localeCompare(a.publishedIso);
        break;
      }
    }
    if (cmp !== 0) return cmp;
    return a.id.localeCompare(b.id);
  });
}
