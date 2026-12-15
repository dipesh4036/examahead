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

export function isValidIsoDate(isoDate: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function formatIstDisplayDate(
  isoDate: string,
  locale: "en" | "gu" = "en",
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

export function formatIstShortDate(
  isoDate: string,
  locale: "en" | "gu" = "en",
): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale === "gu" ? "gu-IN" : "en-GB", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt);
}

export function getIstMonthMeta(
  year: number,
  monthIndex: number,
  locale: "en" | "gu" = "en",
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
    year: firstDay.getUTCFullYear(),
    monthIndex: firstDay.getUTCMonth(),
    label,
    days,
    startOffset: firstDay.getUTCDay(),
    ymPrefix: `${firstDay.getUTCFullYear()}-${String(firstDay.getUTCMonth() + 1).padStart(2, "0")}`,
  };
}

export function shiftMonth(
  year: number,
  monthIndex: number,
  delta: number,
): { year: number; monthIndex: number } {
  const dt = new Date(Date.UTC(year, monthIndex + delta, 1));
  return { year: dt.getUTCFullYear(), monthIndex: dt.getUTCMonth() };
}

export function shiftDay(isoDate: string, deltaDays: number): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function getIstWeekMeta(
  anchorIso: string,
  locale: "en" | "gu" = "en",
): {
  startIso: string;
  endIso: string;
  dates: string[];
  label: string;
} {
  const safeAnchor = isValidIsoDate(anchorIso) ? anchorIso : getTodayIstIso();
  const [y, m, d] = safeAnchor.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = dt.getUTCDay(); // 0 = Sun
  const startIso = shiftDay(safeAnchor, -dayOfWeek);
  const dates = Array.from({ length: 7 }, (_, idx) => shiftDay(startIso, idx));
  const endIso = dates[6]!;
  const label = `${formatIstShortDate(startIso, locale)} to ${formatIstShortDate(endIso, locale)}`;
  return { startIso, endIso, dates, label };
}

export function shiftWeek(anchorIso: string, deltaWeeks: number): string {
  return shiftDay(anchorIso, deltaWeeks * 7);
}

export function diffDaysIst(targetIso: string, todayIso: string): number | null {
  if (!isValidIsoDate(targetIso) || !isValidIsoDate(todayIso)) {
    return null;
  }
  const t = Date.parse(`${targetIso}T00:00:00Z`);
  const base = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(t) || Number.isNaN(base)) return null;
  return Math.round((t - base) / 86_400_000);
}
