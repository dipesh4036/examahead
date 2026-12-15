import {
  MAX_JOB_QUERY_LENGTH,
  normalizeAuthorityParam,
  parsePositiveIntPage,
  type RawSearchParams,
} from "@/features/jobs/query";

export const EXAMS_PAGE_SIZE = 12;
export const SYLLABUS_PAGE_SIZE = 12;
export const PAPERS_PAGE_SIZE = 12;

export interface DirectoryFilterState {
  q: string;
  authority: string;
  page: number;
}

export interface PapersFilterState extends DirectoryFilterState {
  year: string;
}

function readParam(raw: RawSearchParams, key: string): string | undefined {
  if (raw instanceof URLSearchParams) return raw.get(key) ?? undefined;
  const v = raw[key];
  return Array.isArray(v) ? v[0] : v;
}

export function parseDirectorySearchParams(
  raw: RawSearchParams,
): DirectoryFilterState {
  const q = (readParam(raw, "q") ?? "").trim().slice(0, MAX_JOB_QUERY_LENGTH);
  const authority = normalizeAuthorityParam(
    readParam(raw, "authority") ?? readParam(raw, "auth"),
  );
  const page = parsePositiveIntPage(readParam(raw, "page"));
  return { q, authority, page };
}

export function parsePapersSearchParams(
  raw: RawSearchParams,
): PapersFilterState {
  const base = parseDirectorySearchParams(raw);
  const yearRaw = (readParam(raw, "year") ?? "all").trim();
  const year =
    yearRaw === "all" || /^\d{4}$/.test(yearRaw) ? yearRaw : "all";
  return { ...base, year };
}

export function serializeDirectorySearchParams(
  state: DirectoryFilterState,
): URLSearchParams {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.authority !== "all") params.set("authority", state.authority);
  if (state.page > 1) params.set("page", String(state.page));
  return params;
}

export function serializePapersSearchParams(
  state: PapersFilterState,
): URLSearchParams {
  const params = serializeDirectorySearchParams(state);
  if (state.year !== "all") params.set("year", state.year);
  return params;
}
