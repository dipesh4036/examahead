import {
  MAX_JOB_QUERY_LENGTH,
  normalizeAuthorityParam,
  parsePositiveIntPage,
  type RawSearchParams,
} from "@/features/jobs/query";

export const UPDATES_PAGE_SIZE = 12;

export type UpdateSort = "latest" | "oldest" | "unread";

export interface UpdateFilterState {
  q: string;
  authority: string;
  sort: UpdateSort;
  trackedOnly: boolean;
  page: number;
}

export const DEFAULT_UPDATE_FILTERS: UpdateFilterState = {
  q: "",
  authority: "all",
  sort: "latest",
  trackedOnly: false,
  page: 1,
};

const VALID_UPDATE_SORTS = new Set<UpdateSort>(["latest", "oldest", "unread"]);

function readParam(raw: RawSearchParams, key: string): string | undefined {
  if (raw instanceof URLSearchParams) {
    return raw.get(key) ?? undefined;
  }
  const value = raw[key];
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseUpdateSearchParams(raw: RawSearchParams): UpdateFilterState {
  const q = (readParam(raw, "q") ?? "").trim().slice(0, MAX_JOB_QUERY_LENGTH);
  const authority = normalizeAuthorityParam(
    readParam(raw, "authority") ?? readParam(raw, "auth"),
  );
  const sortRaw = readParam(raw, "sort") ?? "";
  const sort: UpdateSort = VALID_UPDATE_SORTS.has(sortRaw as UpdateSort)
    ? (sortRaw as UpdateSort)
    : "latest";
  const trackedRaw = readParam(raw, "tracked");
  const trackedOnly = trackedRaw === "1" || trackedRaw === "true";
  const page = parsePositiveIntPage(readParam(raw, "page"));

  return {
    q,
    authority,
    sort,
    trackedOnly,
    page,
  };
}

export function serializeUpdateSearchParams(
  filters: UpdateFilterState,
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.authority !== "all") params.set("authority", filters.authority);
  if (filters.sort !== "latest") params.set("sort", filters.sort);
  if (filters.trackedOnly) params.set("tracked", "1");
  if (filters.page > 1) params.set("page", String(filters.page));
  return params;
}
