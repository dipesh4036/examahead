import { describe, expect, it } from "bun:test";
import { prisma } from "@/lib/db";
import {
  parseStrictIsoDay,
  rankNewRecruitments,
  resolvePublicationInfo,
  type HomeFeedRecruitmentCandidate,
} from "@/features/dashboard/utils/home-feed";
import { isClosingSoonJob } from "@/features/jobs/utils/filter-jobs";
import type { Recruitment } from "@/features/jobs/types";
import { getDashboardHomeFeeds } from "@/server/repositories/dashboard-repository";

const DB_AVAILABLE = Boolean(
  process.env.DATABASE_URL &&
    (process.env.DATABASE_URL.includes("127.0.0.1") ||
      process.env.DATABASE_URL.includes("localhost"))
);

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

describe("Phase 12.2.5 Home, Jobs & Calendar contract fixes (TDD)", () => {
  const TODAY_IST = "2026-12-17";

  it("rejects timezone-less timestamps and locale strings in parseStrictIsoDay", () => {
    expect(parseStrictIsoDay("2026-12-16T10:00:00")).toBeNull();
    expect(parseStrictIsoDay("16 Dec 2026")).toBeNull();
    expect(parseStrictIsoDay("2026-12-16T18:30:00Z")?.isoDay).toBe("2026-12-17");
    expect(parseStrictIsoDay("2026-12-16")?.isoDay).toBe("2026-12-16");
  });

  it("sorts by effective known date DESC across official and discovered, and never marks future dates NEW", () => {
    const oldOfficial = makeCandidate({
      id: "old-official",
      publishedAtIso: "2026-11-01",
      createdAt: new Date("2026-11-01T06:00:00Z"),
    });
    const recentDiscovered = makeCandidate({
      id: "recent-discovered",
      publishedAtIso: null,
      createdAt: new Date("2026-12-17T05:00:00Z"),
    });
    const sameDayDiscovered = makeCandidate({
      id: "same-day-discovered",
      publishedAtIso: null,
      createdAt: new Date("2026-12-16T05:00:00Z"),
    });
    const sameDayOfficial = makeCandidate({
      id: "same-day-official",
      publishedAtIso: "2026-12-16",
      createdAt: new Date("2026-12-16T04:00:00Z"),
    });

    const ranked = rankNewRecruitments(
      [oldOfficial, sameDayDiscovered, sameDayOfficial, recentDiscovered],
      TODAY_IST,
      5
    );
    expect(ranked.items.map((i) => i.id)).toEqual([
      "recent-discovered",
      "same-day-official",
      "same-day-discovered",
      "old-official",
    ]);

    const futurePub = resolvePublicationInfo(
      { publishedAtIso: "2026-12-20", createdAt: null },
      TODAY_IST
    );
    expect(futurePub.isNew).toBe(false);
  });

  it("excludes postponed, cancelled, and upcoming jobs from isClosingSoonJob", () => {
    const makeJob = (status: Recruitment["status"]) =>
      ({
        id: "j1",
        status,
        dates: { daysRemaining: 3 },
      }) as unknown as Recruitment;

    expect(isClosingSoonJob(makeJob("open"))).toBe(true);
    expect(isClosingSoonJob(makeJob("postponed"))).toBe(false);
    expect(isClosingSoonJob(makeJob("cancelled"))).toBe(false);
    expect(isClosingSoonJob(makeJob("upcoming"))).toBe(false);
  });
});

describe.skipIf(!DB_AVAILABLE)(
  "Phase 12.2.5 Isolated DB Repository Completeness",
  () => {
    it("surfaces newer discovered undated notice past >210 older dated rows and finds closing-soon via indexed date", async () => {
      const prevFlag = process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;
      process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED = "true";
      try {
        const auth = await prisma.recruitingAuthority.upsert({
        where: { code: "GSSSB" },
        update: {},
        create: {
          code: "GSSSB",
          name: "Gujarat Subordinate Service Selection Board",
          portalUrl: "https://gsssb.gujarat.gov.in",
        },
      });

      const prefix = `p1225-${Date.now()}`;
      const now = new Date("2026-12-17T06:00:00Z");

      // Seed 210 older dated rows
      await prisma.recruitment.createMany({
        data: Array.from({ length: 210 }, (_, idx) => ({
          slug: `${prefix}-old-${idx}`,
          authorityId: auth.id,
          adNumber: `${prefix}-OLD-${idx}`,
          title: `Old Dated Post ${idx}`,
          department: "GAD",
          status: "open",
          publishedAtIso: "2026-10-01",
          verificationState: "NEEDS_REVIEW",
          sourceUrl: "https://gpsc.gujarat.gov.in/old",
          createdAt: new Date("2026-10-01T06:00:00Z"),
        })),
      });

      // Seed 1 newer discovered undated row (createdAt 2026-12-17) + 1 closing-soon row (closes 2026-12-18)
      const discovered = await prisma.recruitment.create({
        data: {
          slug: `${prefix}-discovered`,
          authorityId: auth.id,
          adNumber: `${prefix}-DISC`,
          title: "Fresh Discovered Recruitment",
          department: "GAD",
          status: "open",
          publishedAtIso: null,
          verificationState: "NEEDS_REVIEW",
          sourceUrl: "https://gpsc.gujarat.gov.in/fresh",
          createdAt: new Date("2026-12-17T05:00:00Z"),
        },
      });

      const closing = await prisma.recruitment.create({
        data: {
          slug: `${prefix}-closing`,
          authorityId: auth.id,
          adNumber: `${prefix}-CLOSE`,
          title: "Closing Tomorrow Post",
          department: "GAD",
          status: "closing_soon",
          publishedAtIso: "2026-11-15",
          verificationState: "NEEDS_REVIEW",
          sourceUrl: "https://gpsc.gujarat.gov.in/close",
          createdAt: new Date("2026-11-15T06:00:00Z"),
          importantDates: {
            create: {
              kind: "application_close",
              dateIso: "2026-12-18",
              dateLabel: "18 Dec 2026",
              certainty: "confirmed",
            },
          },
        },
      });

      try {
        const feeds = await getDashboardHomeFeeds(now);
        expect(feeds.newRecruitments.items.some((i) => i.id === discovered.id)).toBe(true);
        expect(feeds.closingSoon.items.some((i) => i.id === closing.id)).toBe(true);
      } finally {
        await prisma.recruitment.deleteMany({
          where: { adNumber: { startsWith: prefix } },
        });
      }
      } finally {
        if (prevFlag === undefined) {
          delete process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;
        } else {
          process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED = prevFlag;
        }
      }
    });
  }
);
