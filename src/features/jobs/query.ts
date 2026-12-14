import type { EligibilityState } from "@/components/shared/status-badges";

export const JOBS_PAGE_SIZE = 12;
export const MAX_JOB_PAGE = 10000;
export const MAX_JOB_QUERY_LENGTH = 120;

export type JobTab = "all" | "eligible" | "closing_soon" | "upcoming" | "closed";
export type JobSort =
  | "latest"
  | "closing_soon"
  | "highest_salary"
  | "most_vacancies"
  | "eligibility";
export type SalaryBand = "all" | "under_30k" | "30k_50k" | "50k_plus";
export type DeadlineWindow = "all" | "7_days" | "30_days";
export type ExperienceFilter = "all" | "fresher" | "experienced";
export type JobViewMode = "list" | "grid";

export interface JobFilterState {
  q: string;
  tab: JobTab;
  authority: string;
  qualification: string;
  department: string;
  jobClass: string;
  employmentType: string;
  salaryBand: SalaryBand;
  experience: ExperienceFilter;
  eligibility: EligibilityState | "all";
  deadlineWindow: DeadlineWindow;
  savedOnly: boolean;
  sort: JobSort;
  view: JobViewMode;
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

const VALID_TABS = new Set<JobTab>([
  "all",
  "eligible",
  "closing_soon",
  "upcoming",
  "closed",
]);
const VALID_SORTS = new Set<JobSort>([
  "latest",
  "closing_soon",
  "highest_salary",
  "most_vacancies",
  "eligibility",
]);
const VALID_SALARY = new Set<SalaryBand>([
  "all",
  "under_30k",
  "30k_50k",
  "50k_plus",
]);
const VALID_DEADLINE = new Set<DeadlineWindow>(["all", "7_days", "30_days"]);
const VALID_EXP = new Set<ExperienceFilter>(["all", "fresher", "experienced"]);
const VALID_ELIG = new Set<EligibilityState | "all">([
  "all",
  "eligible",
  "not_eligible",
  "needs_verification",
]);
const VALID_QUALS = new Set([
  "all",
  "12th",
  "graduate",
  "engineering",
  "postgraduate",
]);
const VALID_CLASSES = new Set(["all", "1", "2", "3", "4"]);
const VALID_EMP = new Set(["all", "permanent", "contractual"]);

const AUTHORITY_ALIASES: Record<string, string> = {
  gpsc: "GPSC",
  gsssb: "GSSSB",
  gpssb: "GPSSB",
  ghc: "GHC",
  gprb: "GPRB",
  ojas: "OJAS",
  gpsc_ojas: "GPSC_OJAS",
  seb: "SEB",
  gsrtc: "GSRTC",
};

export type RawSearchParams =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

function readParam(raw: RawSearchParams, key: string): string | undefined {
  if (raw instanceof URLSearchParams) {
    return raw.get(key) ?? undefined;
  }
  const value = raw[key];
  if (Array.isArray(value)) return value[0];
  return value;
}

export function normalizeAuthorityParam(value: string | undefined): string {
  if (!value) return "all";
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "all") return "all";
  const mapped = AUTHORITY_ALIASES[trimmed.toLowerCase()];
  if (mapped) return mapped;
  return trimmed.slice(0, 32);
}

export function parsePositiveIntPage(value: string | undefined): number {
  if (!value) return 1;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return 1;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) return 1;
  return Math.min(parsed, MAX_JOB_PAGE);
}

export function parseJobSearchParams(raw: RawSearchParams): JobFilterState {
  const qRaw = readParam(raw, "q") ?? "";
  const q = qRaw.trim().slice(0, MAX_JOB_QUERY_LENGTH);

  const tabRaw = readParam(raw, "tab") ?? "";
  const tab: JobTab = VALID_TABS.has(tabRaw as JobTab)
    ? (tabRaw as JobTab)
    : "all";

  const authority = normalizeAuthorityParam(
    readParam(raw, "authority") ?? readParam(raw, "auth"),
  );

  const qualRaw = (readParam(raw, "qual") ?? "all").trim().toLowerCase();
  const qualification = VALID_QUALS.has(qualRaw) ? qualRaw : "all";

  const deptRaw = (readParam(raw, "dept") ?? "all").trim();
  const department =
    deptRaw && deptRaw.toLowerCase() !== "all" ? deptRaw.slice(0, 64) : "all";

  const classRaw = (readParam(raw, "class") ?? "all").trim();
  const jobClass = VALID_CLASSES.has(classRaw) ? classRaw : "all";

  const empRaw = (readParam(raw, "emp") ?? "all").trim().toLowerCase();
  const employmentType = VALID_EMP.has(empRaw) ? empRaw : "all";

  const salaryRaw = readParam(raw, "salary") ?? "";
  const salaryBand: SalaryBand = VALID_SALARY.has(salaryRaw as SalaryBand)
    ? (salaryRaw as SalaryBand)
    : "all";

  const expRaw = readParam(raw, "exp") ?? "";
  const experience: ExperienceFilter = VALID_EXP.has(expRaw as ExperienceFilter)
    ? (expRaw as ExperienceFilter)
    : "all";

  const eligRaw = readParam(raw, "eligibility") ?? "";
  const eligibility: EligibilityState | "all" = VALID_ELIG.has(
    eligRaw as EligibilityState | "all",
  )
    ? (eligRaw as EligibilityState | "all")
    : "all";

  const deadlineRaw = readParam(raw, "deadline") ?? "";
  const deadlineWindow: DeadlineWindow = VALID_DEADLINE.has(
    deadlineRaw as DeadlineWindow,
  )
    ? (deadlineRaw as DeadlineWindow)
    : "all";

  const savedRaw = readParam(raw, "saved");
  const savedOnly = savedRaw === "1" || savedRaw === "true";

  const sortRaw = readParam(raw, "sort") ?? "";
  const sort: JobSort = VALID_SORTS.has(sortRaw as JobSort)
    ? (sortRaw as JobSort)
    : "latest";

  const view: JobViewMode = readParam(raw, "view") === "grid" ? "grid" : "list";
  const page = parsePositiveIntPage(readParam(raw, "page"));

  return {
    q,
    tab,
    authority,
    qualification,
    department,
    jobClass,
    employmentType,
    salaryBand,
    experience,
    eligibility,
    deadlineWindow,
    savedOnly,
    sort,
    view,
    page,
  };
}

export function serializeJobSearchParams(
  filters: JobFilterState,
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.tab !== "all") params.set("tab", filters.tab);
  if (filters.authority !== "all") params.set("authority", filters.authority);
  if (filters.qualification !== "all") params.set("qual", filters.qualification);
  if (filters.department !== "all") params.set("dept", filters.department);
  if (filters.jobClass !== "all") params.set("class", filters.jobClass);
  if (filters.employmentType !== "all") params.set("emp", filters.employmentType);
  if (filters.salaryBand !== "all") params.set("salary", filters.salaryBand);
  if (filters.experience !== "all") params.set("exp", filters.experience);
  if (filters.eligibility !== "all")
    params.set("eligibility", filters.eligibility);
  if (filters.deadlineWindow !== "all")
    params.set("deadline", filters.deadlineWindow);
  if (filters.savedOnly) params.set("saved", "1");
  if (filters.sort !== "latest") params.set("sort", filters.sort);
  if (filters.view !== "list") params.set("view", filters.view);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params;
}
