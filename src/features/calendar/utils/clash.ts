import type { ExamCalendarEvent } from "@/features/calendar/types";

export interface ExamClashResult {
  confirmedClashIds: Set<string>;
  sameDayConflictIds: Set<string>;
}

export function parseIstMinutes(time: string | null): number | null {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return null;
  const [hh, mm] = time.split(":").map(Number);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

export function detectExamClashes(events: ExamCalendarEvent[]): ExamClashResult {
  const confirmedClashIds = new Set<string>();
  const sameDayConflictIds = new Set<string>();

  const activeExams = events.filter(
    (e) =>
      e.type === "exam" &&
      e.status !== "cancelled" &&
      e.status !== "postponed",
  );

  for (let i = 0; i < activeExams.length; i++) {
    for (let j = i + 1; j < activeExams.length; j++) {
      const a = activeExams[i]!;
      const b = activeExams[j]!;
      if (a.dateIso !== b.dateIso) continue;

      const aStart = parseIstMinutes(a.startTimeIst);
      const aEnd = parseIstMinutes(a.endTimeIst);
      const bStart = parseIstMinutes(b.startTimeIst);
      const bEnd = parseIstMinutes(b.endTimeIst);

      const aTimed = aStart !== null && aEnd !== null && aStart < aEnd;
      const bTimed = bStart !== null && bEnd !== null && bStart < bEnd;

      if (aTimed && bTimed) {
        if (aStart < bEnd && bStart < aEnd) {
          confirmedClashIds.add(a.id);
          confirmedClashIds.add(b.id);
        }
      } else {
        sameDayConflictIds.add(a.id);
        sameDayConflictIds.add(b.id);
      }
    }
  }

  return { confirmedClashIds, sameDayConflictIds };
}
