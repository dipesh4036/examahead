import { describe, expect, it } from "bun:test";
import {
  diffDaysIst,
  formatIstDisplayDate,
  getIstMonthMeta,
  getTodayIstIso,
  shiftMonth,
} from "@/lib/dates";
import { isNonRecruitmentNoticeTitle } from "@/server/validation/notice-filter";

describe("Phase 11.5 dashboard IST dates, unicode notice filters & ranking", () => {
  it("computes Asia/Kolkata date across UTC midnight and year boundaries", () => {
    // 2026-12-31 20:00 UTC is 2027-01-01 01:30 IST
    const newYearUtc = new Date("2026-12-31T20:00:00Z");
    expect(getTodayIstIso(newYearUtc)).toBe("2027-01-01");
    expect(formatIstDisplayDate("2027-01-01", "en")).toContain("2027");
  });

  it("handles calendar month/year transitions cleanly", () => {
    const jan = shiftMonth(2026, 11, 1);
    expect(jan).toEqual({ year: 2027, monthIndex: 0 });

    const dec = shiftMonth(2027, 0, -1);
    expect(dec).toEqual({ year: 2026, monthIndex: 11 });

    const meta = getIstMonthMeta(2027, 0, "en");
    expect(meta.days).toBe(31);
    expect(meta.ymPrefix).toBe("2027-01");
  });

  it("calculates IST day differences and rejects missing/invalid dates", () => {
    expect(diffDaysIst("2026-12-14", "2026-12-14")).toBe(0);
    expect(diffDaysIst("2026-12-17", "2026-12-14")).toBe(3);
    expect(diffDaysIst("2026-12-10", "2026-12-14")).toBe(-4);
    expect(diffDaysIst("", "2026-12-14")).toBeNull();
    expect(diffDaysIst("invalid", "2026-12-14")).toBeNull();
  });

  it("excludes unicode en-dash and em-dash OPT-OUT notices while preserving real recruitments", () => {
    expect(
      isNonRecruitmentNoticeTitle(
        "11 Dec 17/2025-26 Work Assistant ઉમેદવારી સ્વૈચ્છિક પરત ખેંચવા (OPT – OUT) વધુ એક તક"
      )
    ).toBe(true);
    expect(
      isNonRecruitmentNoticeTitle("Notice for OPT — OUT option")
    ).toBe(true);
    expect(
      isNonRecruitmentNoticeTitle(
        "GPSC - Naval Architect, Class-1, Gujarat Maritime Board"
      )
    ).toBe(false);
  });
});
