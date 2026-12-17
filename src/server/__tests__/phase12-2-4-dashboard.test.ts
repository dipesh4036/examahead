import { describe, expect, it } from "bun:test";
import {
  parseStrictIsoDay,
  rankNewRecruitments,
  resolvePublicationInfo,
  selectClosingSoon,
  selectLatestExamUpdates,
  type HomeFeedRecruitmentCandidate,
} from "@/features/dashboard/utils/home-feed";

function makeCandidate(
  overrides: Partial<HomeFeedRecruitmentCandidate> & { id: string }
): HomeFeedRecruitmentCandidate {
  return {
    slug: `slug-${overrides.id}`,
    title: `Recruitment ${overrides.id}`,
    titleGu: `ભરતી ${overrides.id}`,
    authority: "GPSC",
    authorityShort: "GPSC",
    adNumber: `AD-${overrides.id}/2026-27`,
    status: "open",
    verificationState: "NEEDS_REVIEW",
    publishedAtIso: "2026-12-10",
    createdAt: new Date("2026-12-10T06:00:00Z"),
    applicationStartIso: "2026-12-10",
    applicationCloseIso: "2026-12-25",
    applicationCloseLabel: "25 Dec 2026",
    vacanciesTotal: 50,
    qualificationShort: "Graduate",
    sourceUrl: "https://gpsc.gujarat.gov.in/notice",
    ...overrides,
  };
}

describe("Phase 12.2.4 Home Feed pure logic (TDD)", () => {
  const TODAY_IST = "2026-12-17";

  it("puts newly published 16 Dec notice (closes 30 Dec) first in New Recruitments, and 18 Dec notice first in Closing Soon", () => {
    const newNotice = makeCandidate({
      id: "new-16",
      publishedAtIso: "2026-12-16",
      applicationCloseIso: "2026-12-30",
      applicationCloseLabel: "30 Dec 2026",
    });
    const oldUrgent = makeCandidate({
      id: "old-18",
      publishedAtIso: "2026-11-20",
      applicationCloseIso: "2026-12-18",
      applicationCloseLabel: "18 Dec 2026",
      status: "closing_soon",
    });
    const olderClosing = Array.from({ length: 10 }, (_, idx) =>
      makeCandidate({
        id: `closing-${idx}`,
        publishedAtIso: "2026-11-15",
        applicationCloseIso: "2026-12-19",
        status: "closing_soon",
      })
    );

    const newList = rankNewRecruitments(
      [oldUrgent, ...olderClosing, newNotice],
      TODAY_IST,
      5
    );
    expect(newList.items[0].id).toBe("new-16");
    expect(newList.items[0].publication.isNew).toBe(true);
    expect(newList.items).toHaveLength(5);

    const closingList = selectClosingSoon(
      [newNotice, ...olderClosing, oldUrgent],
      TODAY_IST,
      3
    );
    expect(closingList.items[0].id).toBe("old-18");
    expect(closingList.items[0].daysRemaining).toBe(1);
    expect(closingList.items).toHaveLength(3);
  });

  it("keeps genuine new notice with null deadline and never fabricates official publication date from createdAt", () => {
    const noDeadline = makeCandidate({
      id: "no-deadline",
      publishedAtIso: "2026-12-16",
      applicationCloseIso: null,
      applicationCloseLabel: null,
    });
    const noPubDate = makeCandidate({
      id: "no-pub",
      publishedAtIso: null,
      createdAt: new Date("2026-12-16T08:00:00Z"),
    });

    const ranked = rankNewRecruitments([noPubDate, noDeadline], TODAY_IST, 5);
    expect(ranked.items[0].id).toBe("no-deadline");
    expect(ranked.items[0].applicationCloseLabel).toBeNull();
    expect(ranked.items[1].id).toBe("no-pub");
    expect(ranked.items[1].publication.kind).toBe("discovered");
    expect(ranked.items[1].publication.isNew).toBe(false);
    expect(ranked.items[1].publication.labelEn).toBe("Found on ExamAhead");
  });

  it("handles IST midnight rollover, leap-day validation, and deterministic equal-date tie-breakers", () => {
    // 2026-12-16T18:45:00Z is 2026-12-17 00:15 IST
    const istNextDay = parseStrictIsoDay("2026-12-16T18:45:00Z");
    expect(istNextDay?.isoDay).toBe("2026-12-17");

    // 2026 is not a leap year
    expect(parseStrictIsoDay("2026-02-29")).toBeNull();
    expect(parseStrictIsoDay("2024-02-29")?.isoDay).toBe("2024-02-29");

    const pub = resolvePublicationInfo(
      { publishedAtIso: "2026-12-17", createdAt: null },
      TODAY_IST
    );
    expect(pub.isNew).toBe(true);

    const tieB = makeCandidate({ id: "b-id", publishedAtIso: "2026-12-16" });
    const tieA = makeCandidate({ id: "a-id", publishedAtIso: "2026-12-16" });
    const ranked = rankNewRecruitments([tieB, tieA], TODAY_IST, 5);
    expect(ranked.items.map((i) => i.id)).toEqual(["a-id", "b-id"]);
  });

  it("excludes postponed, cancelled, closed, future-opening, and +8d items from Closing Soon", () => {
    const validToday = makeCandidate({
      id: "today",
      applicationCloseIso: "2026-12-17",
    });
    const validPlus7 = makeCandidate({
      id: "plus-7",
      applicationCloseIso: "2026-12-24",
    });
    const excludedPlus8 = makeCandidate({
      id: "plus-8",
      applicationCloseIso: "2026-12-25",
    });
    const excludedPostponed = makeCandidate({
      id: "postponed",
      status: "postponed",
      applicationCloseIso: "2026-12-18",
    });
    const excludedCancelled = makeCandidate({
      id: "cancelled",
      status: "cancelled",
      applicationCloseIso: "2026-12-18",
    });
    const excludedUpcoming = makeCandidate({
      id: "upcoming",
      status: "upcoming",
      applicationStartIso: "2026-12-20",
      applicationCloseIso: "2026-12-22",
    });

    const closing = selectClosingSoon(
      [
        excludedPlus8,
        excludedPostponed,
        excludedCancelled,
        excludedUpcoming,
        validPlus7,
        validToday,
      ],
      TODAY_IST,
      5
    );
    expect(closing.items.map((i) => i.id)).toEqual(["today", "plus-7"]);
  });

  it("deduplicates same authority + adNumber and excludes non-recruitment titles and new-recruitment updates", () => {
    const dup1 = makeCandidate({
      id: "1",
      authorityShort: "GSSSB",
      adNumber: "471/2026-27",
      publishedAtIso: "2026-12-16",
    });
    const dup2 = makeCandidate({
      id: "2",
      authorityShort: "GSSSB",
      adNumber: "471/2026-27",
      publishedAtIso: "2026-12-16",
    });
    const optOut = makeCandidate({
      id: "3",
      title: "Notice for OPT – OUT option",
      publishedAtIso: "2026-12-17",
    });

    const ranked = rankNewRecruitments([dup1, dup2, optOut], TODAY_IST, 5);
    expect(ranked.items.map((i) => i.id)).toEqual(["1"]);

    const updates = selectLatestExamUpdates(
      [
        { id: "u1", category: "new_recruitment", publishedAtMs: 300 },
        { id: "u2", category: "admit_card", publishedAtMs: 200 },
        { id: "u3", category: "result", publishedAtMs: 100 },
      ],
      5
    );
    expect(updates.map((u) => u.id)).toEqual(["u2", "u3"]);
  });
});
