import type { ExamCalendarEvent } from "@/features/calendar/types";

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function formatIcsDateTime(dateIso: string, timeIst: string | null): string {
  const compactDate = dateIso.replace(/-/g, "");
  if (!timeIst) return compactDate;
  const [hh, mm] = timeIst.split(":");
  return `${compactDate}T${hh}${mm}00`;
}

export function generateIcsContent(events: ExamCalendarEvent[]): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ExamAhead//Gujarat Exam Calendar//EN",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:ExamAhead Gujarat Exams",
    "X-WR-TIMEZONE:Asia/Kolkata",
  ];

  for (const event of events) {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${event.id}@examahead.local`);
    lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
    if (event.startTimeIst) {
      lines.push(
        `DTSTART;TZID=Asia/Kolkata:${formatIcsDateTime(event.dateIso, event.startTimeIst)}`
      );
      if (event.endTimeIst) {
        lines.push(
          `DTEND;TZID=Asia/Kolkata:${formatIcsDateTime(event.dateIso, event.endTimeIst)}`
        );
      }
    } else {
      lines.push(`DTSTART;VALUE=DATE:${formatIcsDateTime(event.dateIso, null)}`);
    }
    lines.push(
      `DESCRIPTION:${escapeIcsText(
        `${event.authorityShort} (${event.adNumber}) — ${event.summary}\nSource: ${event.officialUrl}`
      )}`
    );
    lines.push(`URL:${event.officialUrl}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadIcsFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
