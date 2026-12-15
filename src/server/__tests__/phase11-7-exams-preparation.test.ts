import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseCalendarSearchParams } from "@/features/calendar/query";
import type { ExamCalendarEvent } from "@/features/calendar/types";
import { detectExamClashes } from "@/features/calendar/utils/clash";
import { foldIcsLine, generateIcsContent } from "@/features/calendar/utils/ics";
import {
  parseDirectorySearchParams,
  parsePapersSearchParams,
} from "@/features/preparation/query";
import {
  getIstMonthMeta,
  getIstWeekMeta,
  isValidIsoDate,
  shiftDay,
  shiftMonth,
  shiftWeek,
} from "@/lib/dates";

function makeEvent(overrides: Partial<ExamCalendarEvent> = {}): ExamCalendarEvent {
  return {
    id: "ev-1",
    recruitmentId: "rec-1",
    recruitmentSlug: "gpsc-1-2026",
    title: "GPSC Class 1-2 Prelims",
    titleGu: "GPSC વર્ગ ૧-૨ પ્રિલિમ્સ",
    authorityShort: "GPSC",
    adNumber: "1/2026-27",
    dateIso: "2026-12-20",
    startTimeIst: null,
    endTimeIst: null,
    type: "exam",
    status: "confirmed",
    summary: "Preliminary examination",
    summaryGu: "પ્રારંભિક પરીક્ષા",
    officialUrl: "https://gpsc.gujarat.gov.in/notice.pdf",
    verificationStatus: "verified",
    ...overrides,
  };
}

describe("Phase 11.7: IST Date Arithmetic & Calendar Transitions", () => {
  test("handles Dec->Jan year transitions and leap-year February", () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, monthIndex: 0 });
    expect(shiftMonth(2027, 0, -1)).toEqual({ year: 2026, monthIndex: 11 });

    expect(getIstMonthMeta(2024, 1).days).toBe(29); // leap year
    expect(getIstMonthMeta(2026, 1).days).toBe(28); // non-leap year

    const week = getIstWeekMeta("2026-12-30");
    expect(week.startIso).toBe("2026-12-27");
    expect(week.endIso).toBe("2027-01-02");
    expect(week.dates.length).toBe(7);
    expect(shiftWeek("2026-12-30", 1)).toBe("2027-01-06");
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
  });

  test("rejects impossible calendar dates", () => {
    expect(isValidIsoDate("2024-02-29")).toBe(true);
    expect(isValidIsoDate("2026-02-29")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
  });
});

describe("Phase 11.7: Exam Clash Detection", () => {
  test("confirms overlap only when both intervals are timed and overlap", () => {
    const a = makeEvent({ id: "a", startTimeIst: "10:00", endTimeIst: "12:00" });
    const b = makeEvent({ id: "b", startTimeIst: "11:30", endTimeIst: "13:30" });
    const res = detectExamClashes([a, b]);
    expect(res.confirmedClashIds.has("a")).toBe(true);
    expect(res.confirmedClashIds.has("b")).toBe(true);
    expect(res.sameDayConflictIds.size).toBe(0);
  });

  test("treats adjacent endpoints as non-overlapping", () => {
    const a = makeEvent({ id: "a", startTimeIst: "10:00", endTimeIst: "12:00" });
    const b = makeEvent({ id: "b", startTimeIst: "12:00", endTimeIst: "14:00" });
    const res = detectExamClashes([a, b]);
    expect(res.confirmedClashIds.size).toBe(0);
    expect(res.sameDayConflictIds.size).toBe(0);
  });

  test("classifies untimed same-day exams as possible same-day conflicts, not confirmed overlaps", () => {
    const a = makeEvent({ id: "a", startTimeIst: null, endTimeIst: null });
    const b = makeEvent({ id: "b", startTimeIst: "10:00", endTimeIst: "12:00" });
    const cancelled = makeEvent({ id: "c", status: "cancelled" });
    const res = detectExamClashes([a, b, cancelled]);
    expect(res.confirmedClashIds.size).toBe(0);
    expect(res.sameDayConflictIds.has("a")).toBe(true);
    expect(res.sameDayConflictIds.has("b")).toBe(true);
    expect(res.sameDayConflictIds.has("c")).toBe(false);
  });
});

describe("Phase 11.7: RFC 5545 ICS Export", () => {
  test("emits CRLF, DTSTAMP, UTC timed events without inventing missing end times, and exclusive all-day DTEND", () => {
    const timedNoEnd = makeEvent({
      id: "ev-timed",
      dateIso: "2026-12-20",
      startTimeIst: "10:00",
      endTimeIst: null,
      status: "tentative",
    });
    const allDay = makeEvent({
      id: "ev-allday",
      dateIso: "2026-12-31",
      startTimeIst: null,
      endTimeIst: null,
      status: "cancelled",
    });

    const ics = generateIcsContent([timedNoEnd, allDay], new Date("2026-12-15T12:00:00Z"));
    expect(ics.includes("\r\n")).toBe(true);
    expect(ics).toContain("DTSTAMP:20261215T120000Z");
    expect(ics).toContain("DTSTART:20261220T043000Z");
    expect(ics).toContain("STATUS:TENTATIVE");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
    expect(ics).toContain("STATUS:CANCELLED");

    // Verify timed event without endTimeIst does NOT emit a fabricated DTEND
    const firstVevent = ics.split("BEGIN:VEVENT")[1]!.split("END:VEVENT")[0]!;
    expect(firstVevent).not.toContain("DTEND:");
  });

  test("strips header injection and rejects non-HTTP URLs, and folds long lines <= 75 octets", () => {
    const evil = makeEvent({
      id: "ev-1\r\nX-EVIL:true",
      officialUrl: "javascript:alert(1)",
    });
    const ics = generateIcsContent([evil]);
    expect(ics).not.toContain("X-EVIL:true");
    expect(ics).not.toContain("javascript:");

    const longLine = `SUMMARY:${"અ".repeat(40)}`;
    const folded = foldIcsLine(longLine);
    const encoder = new TextEncoder();
    for (const part of folded.split("\r\n")) {
      expect(encoder.encode(part).length).toBeLessThanOrEqual(75);
    }
  });
});

describe("Phase 11.7: Query Parsing & Regression Contracts", () => {
  test("parses calendar, directory, and papers query params safely", () => {
    const cal = parseCalendarSearchParams(
      { view: "invalid", month: "2026-99", date: "bad", auth: "gpsc", tracked: "1" },
      "2026-12-15",
    );
    expect(cal.view).toBe("month");
    expect(cal.month).toBe("2026-12");
    expect(cal.date).toBe("2026-12-15");
    expect(cal.authority).toBe("GPSC");
    expect(cal.trackedOnly).toBe(true);

    const dir = parseDirectorySearchParams({ q: "  gpsc ", auth: "gsssb", page: "-2" });
    expect(dir.q).toBe("gpsc");
    expect(dir.authority).toBe("GSSSB");
    expect(dir.page).toBe(1);

    const papers = parsePapersSearchParams({ year: "2024", page: "3" });
    expect(papers.year).toBe("2024");
    expect(papers.page).toBe(3);
  });

  test("enforces clean source contracts across calendar, exam hubs, and papers", () => {
    const root = process.cwd();
    const calView = readFileSync(
      path.join(root, "src/features/calendar/components/exam-calendar-view.tsx"),
      "utf8",
    );
    expect(calView).not.toContain("const MONTHS =");
    expect(calView).not.toContain("const WEEKS =");
    expect(calView).not.toContain("#263C30");
    expect(calView).not.toContain("#E8D5A7");

    const papersView = readFileSync(
      path.join(root, "src/features/preparation/components/papers-library-view.tsx"),
      "utf8",
    );
    expect(papersView).not.toContain("Mock index");

    const examDetailPage = readFileSync(
      path.join(root, "src/app/(public)/exams/[slug]/page.tsx"),
      "utf8",
    );
    expect(examDetailPage).toContain("hub.recruitmentId");
  });
});
