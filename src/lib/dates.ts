/**
 * Shared Asia/Kolkata (IST) calendar & deadline date utilities.
 */

export function getTodayIstIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function formatIstDisplayDate(
  isoDate: string,
  locale: "en" | "gu" = "en"
): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale === "gu" ? "gu-IN" : "en-IN", {
    timeZone: "UTC",
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt);
}

export function getIstMonthMeta(
  year: number,
  monthIndex: number,
  locale: "en" | "gu" = "en"
): {
  year: number;
  monthIndex: number;
  label: string;
  days: number;
  startOffset: number;
  ymPrefix: string;
} {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const label = new Intl.DateTimeFormat(locale === "gu" ? "gu-IN" : "en-US", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(firstDay);

  return {
    year,
    monthIndex,
    label,
    days,
    startOffset: firstDay.getUTCDay(),
    ymPrefix: `${year}-${String(monthIndex + 1).padStart(2, "0")}`,
  };
}

export function shiftMonth(
  year: number,
  monthIndex: number,
  delta: number
): { year: number; monthIndex: number } {
  const dt = new Date(Date.UTC(year, monthIndex + delta, 1));
  return { year: dt.getUTCFullYear(), monthIndex: dt.getUTCMonth() };
}

export function diffDaysIst(targetIso: string, todayIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetIso) || !/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) {
    return null;
  }
  const t = Date.parse(`${targetIso}T00:00:00Z`);
  const base = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(t) || Number.isNaN(base)) return null;
  return Math.round((t - base) / 86_400_000);
}
