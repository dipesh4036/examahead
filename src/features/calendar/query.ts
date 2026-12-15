import type { CalendarEventType } from "@/features/calendar/types";
import { normalizeAuthorityParam, type RawSearchParams } from "@/features/jobs/query";
import { getTodayIstIso, isValidIsoDate } from "@/lib/dates";

export type CalendarViewMode = "month" | "week" | "agenda";

export interface CalendarFilterState {
  view: CalendarViewMode;
  month: string; // YYYY-MM
  date: string; // YYYY-MM-DD
  authority: string;
  type: CalendarEventType | "all";
  trackedOnly: boolean;
}

const VALID_VIEWS = new Set<CalendarViewMode>(["month", "week", "agenda"]);
const VALID_TYPES = new Set<CalendarEventType | "all">([
  "all",
  "application_start",
  "application_close",
  "fee_deadline",
  "admit_card",
  "exam",
  "doc_verification",
  "result",
]);

function readParam(raw: RawSearchParams, key: string): string | undefined {
  if (raw instanceof URLSearchParams) return raw.get(key) ?? undefined;
  const v = raw[key];
  return Array.isArray(v) ? v[0] : v;
}

export function parseCalendarSearchParams(
  raw: RawSearchParams,
  todayIstIso: string = getTodayIstIso(),
): CalendarFilterState {
  const viewRaw = readParam(raw, "view") ?? "";
  const view: CalendarViewMode = VALID_VIEWS.has(viewRaw as CalendarViewMode)
    ? (viewRaw as CalendarViewMode)
    : "month";

  const dateRaw = readParam(raw, "date") ?? "";
  const date = isValidIsoDate(dateRaw) ? dateRaw : todayIstIso;

  const monthRaw = readParam(raw, "month") ?? "";
  const defaultMonth = date.slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(monthRaw)
    ? monthRaw
    : defaultMonth;

  const authority = normalizeAuthorityParam(
    readParam(raw, "authority") ?? readParam(raw, "auth"),
  );

  const typeRaw = readParam(raw, "type") ?? "all";
  const type: CalendarEventType | "all" = VALID_TYPES.has(
    typeRaw as CalendarEventType | "all",
  )
    ? (typeRaw as CalendarEventType | "all")
    : "all";

  const trackedRaw = readParam(raw, "tracked");
  const trackedOnly = trackedRaw === "1" || trackedRaw === "true";

  return { view, month, date, authority, type, trackedOnly };
}

export function serializeCalendarSearchParams(
  state: CalendarFilterState,
  todayIstIso: string,
): URLSearchParams {
  const params = new URLSearchParams();
  if (state.view !== "month") params.set("view", state.view);
  if (state.month !== todayIstIso.slice(0, 7)) params.set("month", state.month);
  if (state.date !== todayIstIso) params.set("date", state.date);
  if (state.authority !== "all") params.set("authority", state.authority);
  if (state.type !== "all") params.set("type", state.type);
  if (state.trackedOnly) params.set("tracked", "1");
  return params;
}
