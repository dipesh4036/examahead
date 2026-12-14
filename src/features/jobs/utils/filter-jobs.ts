import type { EligibilityState } from "@/components/shared/status-badges";
import type {
  EmploymentType,
  JobClass,
  Recruitment,
} from "@/features/jobs/types";

export type JobTab = "all" | "eligible" | "closing_soon" | "upcoming" | "closed";
export type JobSort =
  | "latest"
  | "closing_soon"
  | "highest_salary"
  | "most_vacancies"
  | "eligibility";
export type SalaryBand = "all" | "under_30k" | "30k_50k" | "50k_plus";
export type DeadlineWindow = "all" | "7_days" | "30_days";

export interface JobFilterState {
  q: string;
  tab: JobTab;
  authority: string;
  qualification: string;
  department: string;
  jobClass: string;
  employmentType: string;
  salaryBand: SalaryBand;
  experience: "all" | "fresher" | "experienced";
  eligibility: EligibilityState | "all";
  deadlineWindow: DeadlineWindow;
  savedOnly: boolean;
  sort: JobSort;
  view: "list" | "grid";
  page: number;
}

export const DEFAULT_JOB_FILTERS: JobFilterState = {
  q: "",
  tab: "all",
  authority: "all",
  qualification: "all",
  department: "all",
  jobClass: "all",
  employmentType: "all",
  salaryBand: "all",
  experience: "all",
  eligibility: "all",
  deadlineWindow: "all",
  savedOnly: false,
  sort: "latest",
  view: "list",
  page: 1,
};

const ELIGIBILITY_RANK: Record<EligibilityState, number> = {
  eligible: 0,
  needs_verification: 1,
  not_eligible: 2,
};

export function filterAndSortJobs(
  jobs: Recruitment[],
  filters: JobFilterState,
  bookmarkedIds: string[]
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
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.tab === "eligible" && job.eligibility.overallStatus !== "eligible") {
      return false;
    }
    if (
      filters.tab === "closing_soon" &&
      job.status !== "closing_soon" &&
      !(job.dates.daysRemaining !== null && job.dates.daysRemaining <= 7)
    ) {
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
      if (job.salary.monthlyNumericMin === null || job.salary.monthlyNumericMin >= 30000) {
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
      if (job.salary.monthlyNumericMin === null || job.salary.monthlyNumericMin < 50000) {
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
        job.dates.daysRemaining === null ||
        job.dates.daysRemaining < 0 ||
        job.dates.daysRemaining > 7
      ) {
        return false;
      }
    }
    if (filters.deadlineWindow === "30_days") {
      if (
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
    switch (filters.sort) {
      case "closing_soon": {
        const da =
          a.dates.daysRemaining !== null && a.dates.daysRemaining >= 0
            ? a.dates.daysRemaining
            : 9999;
        const db =
          b.dates.daysRemaining !== null && b.dates.daysRemaining >= 0
            ? b.dates.daysRemaining
            : 9999;
        return da - db;
      }
      case "highest_salary":
        return (b.salary.monthlyNumericMin ?? -1) - (a.salary.monthlyNumericMin ?? -1);
      case "most_vacancies":
        return (b.vacancies.total ?? -1) - (a.vacancies.total ?? -1);
      case "eligibility":
        return (
          ELIGIBILITY_RANK[a.eligibility.overallStatus] -
          ELIGIBILITY_RANK[b.eligibility.overallStatus]
        );
      case "latest":
      default:
        return b.publishedIso.localeCompare(a.publishedIso);
    }
  });
}
