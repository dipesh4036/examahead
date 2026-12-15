import type { ExamCalendarEvent } from "@/features/calendar/types";
import { isValidIsoDate, shiftDay } from "@/lib/dates";

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n][\s\S]*$/, "").replace(/[\x00-\x1f\x7f]/g, "").trim();
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function safeHttpUrl(rawUrl: string): string | null {
  const cleaned = sanitizeHeaderValue(rawUrl);
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * RFC 5545 §3.1: Content lines MUST NOT be longer than 75 octets.
 * Folds lines cleanly at UTF-8 character boundaries using CRLF + single space.
 */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(line);
  if (bytes.length <= 75) return line;

  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;
  const maxBytesFirst = 75;
  const maxBytesContinuation = 74; // leading space takes 1 octet
  let limit = maxBytesFirst;

  for (const char of line) {
    const charBytes = encoder.encode(char).length;
    if (currentBytes + charBytes > limit && current.length > 0) {
      chunks.push(current);
      current = ` ${char}`;
      currentBytes = 1 + charBytes;
      limit = maxBytesContinuation + 1;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }
  if (current) chunks.push(current);
  return chunks.join("\r\n");
}

function formatUtcStamp(date: Date = new Date()): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

/**
 * Converts an IST (Asia/Kolkata, UTC+05:30, no DST) date + HH:MM into UTC YYYYMMDDTHHMMSSZ.
 */
function istToUtcIcs(dateIso: string, timeIst: string): string | null {
  if (!isValidIsoDate(dateIso) || !/^\d{2}:\d{2}$/.test(timeIst)) return null;
  const [y, m, d] = dateIso.split("-").map(Number);
  const [hh, mm] = timeIst.split(":").map(Number);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0) - 330 * 60_000;
  return formatUtcStamp(new Date(utcMs));
}

function mapIcsStatus(status: ExamCalendarEvent["status"]): string {
  if (status === "cancelled") return "CANCELLED";
  if (status === "tentative" || status === "postponed") return "TENTATIVE";
  return "CONFIRMED";
}

export function generateIcsContent(
  events: ExamCalendarEvent[],
  generatedAt: Date = new Date(),
): string {
  const dtStamp = formatUtcStamp(generatedAt);
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ExamAhead//Gujarat Exam Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:ExamAhead Gujarat Exams",
    "X-WR-TIMEZONE:Asia/Kolkata",
  ];

  for (const event of events) {
    if (!isValidIsoDate(event.dateIso)) continue;

    const uid = sanitizeHeaderValue(event.id) || "event";
    const startUtc = event.startTimeIst
      ? istToUtcIcs(event.dateIso, event.startTimeIst)
      : null;
    const endUtc =
      startUtc && event.endTimeIst
        ? istToUtcIcs(event.dateIso, event.endTimeIst)
        : null;

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${uid}@examahead.local`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
    lines.push(`STATUS:${mapIcsStatus(event.status)}`);

    if (startUtc) {
      lines.push(`DTSTART:${startUtc}`);
      if (endUtc && endUtc > startUtc) {
        lines.push(`DTEND:${endUtc}`);
      }
    } else {
      const compactStart = event.dateIso.replace(/-/g, "");
      const compactEnd = shiftDay(event.dateIso, 1).replace(/-/g, "");
      lines.push(`DTSTART;VALUE=DATE:${compactStart}`);
      lines.push(`DTEND;VALUE=DATE:${compactEnd}`);
    }

    const safeUrl = safeHttpUrl(event.officialUrl);
    const descParts = [
      `${event.authorityShort} (${event.adNumber}): ${event.summary}`,
      safeUrl ? `Source: ${safeUrl}` : null,
    ].filter(Boolean);
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`);
    if (safeUrl) {
      lines.push(`URL:${safeUrl}`);
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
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
