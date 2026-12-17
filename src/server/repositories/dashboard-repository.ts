import { Prisma } from "@prisma/client";
import { formatIstDisplayDate, getTodayIstIso } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import type { DashboardHomeFeeds } from "@/features/dashboard/types";
import {
  rankNewRecruitments,
  selectClosingSoon,
  selectLatestExamUpdates,
  type HomeFeedRecruitmentCandidate,
} from "@/features/dashboard/utils/home-feed";
import {
  isNonRecruitmentNoticeTitle,
  NON_RECRUITMENT_TITLE_TERMS,
} from "@/server/validation/notice-filter";

function addDaysToIsoDay(isoDay: string, days: number): string {
  const dt = new Date(`${isoDay}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function mapCategory(
  cat: string
): DashboardHomeFeeds["latestUpdates"]["items"][number]["category"] {
  switch (cat) {
    case "admit-cards":
      return "admit_card";
    case "results":
      return "result";
    case "answer-keys":
      return "answer_key";
    case "exam-schedule":
      return "exam_schedule";
    case "document-verification":
      return "doc_verification";
    default:
      return "corrigendum";
  }
}

function mapCategoryLabels(cat: string): { en: string; gu: string } {
  switch (cat) {
    case "admit-cards":
      return { en: "Admit Card", gu: "કોલ લેટર" };
    case "results":
      return { en: "Result", gu: "પરિણામ" };
    case "answer-keys":
      return { en: "Answer Key", gu: "આન્સર કી" };
    case "exam-schedule":
      return { en: "Exam Schedule", gu: "પરીક્ષા કાર્યક્રમ" };
    case "document-verification":
      return { en: "Doc Verification", gu: "દસ્તાવેજ ચકાસણી" };
    default:
      return { en: "Corrigendum", gu: "સુધારો" };
  }
}

function mapRowToCandidate(row: {
  id: string;
  slug: string;
  title: string;
  titleGu: string | null;
  adNumber: string;
  status: string | null;
  verificationState: string;
  publishedAtIso: string | null;
  createdAt: Date;
  sourceUrl: string;
  authority: { code: string; name: string } | null;
  vacancy: { total: number } | null;
  eligibilityRule: { educationSummary: string | null } | null;
  importantDates: Array<{
    kind: string;
    dateIso: string | null;
    dateLabel: string | null;
  }>;
}): HomeFeedRecruitmentCandidate {
  const start = row.importantDates.find((d) => d.kind === "application_start");
  const close = row.importantDates.find((d) => d.kind === "application_close");
  const authorityShort =
    row.authority?.code === "GPSC_OJAS"
      ? "GPSC"
      : row.authority?.code ?? "OTHER";

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    titleGu: row.titleGu ?? row.title,
    authority: row.authority?.name ?? authorityShort,
    authorityShort,
    adNumber: row.adNumber,
    status: row.status ?? "open",
    verificationState: row.verificationState,
    publishedAtIso: row.publishedAtIso,
    createdAt: row.createdAt,
    applicationStartIso: start?.dateIso ?? null,
    applicationCloseIso: close?.dateIso ?? null,
    applicationCloseLabel: close?.dateIso
      ? formatIstDisplayDate(close.dateIso, "en")
      : close?.dateLabel ?? null,
    vacanciesTotal: row.vacancy?.total ?? null,
    qualificationShort: row.eligibilityRule?.educationSummary ?? null,
    sourceUrl: row.sourceUrl,
  };
}

const RECRUITMENT_CARD_SELECT = {
  id: true,
  slug: true,
  title: true,
  titleGu: true,
  adNumber: true,
  status: true,
  verificationState: true,
  publishedAtIso: true,
  createdAt: true,
  sourceUrl: true,
  authority: { select: { code: true, name: true } },
  vacancy: { select: { total: true } },
  eligibilityRule: { select: { educationSummary: true } },
  importantDates: {
    where: { kind: { in: ["application_start", "application_close"] } },
    select: { kind: true, dateIso: true, dateLabel: true },
  },
} satisfies Prisma.RecruitmentSelect;

export async function getDashboardHomeFeeds(
  now: Date = new Date()
): Promise<DashboardHomeFeeds> {
  const todayIstIso = getTodayIstIso(now);
  const plus7IstIso = addDaysToIsoDay(todayIstIso, 7);

  if (!isDatabaseConfigured()) {
    return {
      todayIstIso,
      lastCheckedIst: null,
      newRecruitments: { status: "error", items: [], totalCount: 0, hasMore: false },
      closingSoon: { status: "error", items: [], totalCount: 0, hasMore: false },
      latestUpdates: { status: "error", items: [] },
      upcomingExams: { status: "error", items: [] },
    };
  }

  const baseWhere: Prisma.RecruitmentWhereInput = {
    verificationState: { in: ["VERIFIED", "NEEDS_REVIEW", "PENDING"] },
    NOT: NON_RECRUITMENT_TITLE_TERMS.map((term) => ({
      title: { contains: term, mode: "insensitive" as const },
    })),
  };

  const batchSize = 50;
  const maxPages = 12;

  async function fetchDatedNewCandidates() {
    const collected: HomeFeedRecruitmentCandidate[] = [];
    let lastIso: string | null = null;
    let lastId: string | null = null;
    for (let page = 0; page < maxPages && collected.length < 15; page++) {
      const rows: Prisma.RecruitmentGetPayload<{
        select: typeof RECRUITMENT_CARD_SELECT;
      }>[] = await prisma.recruitment.findMany({
        where: {
          ...baseWhere,
          publishedAtIso: { not: null },
          OR: [
            { status: null },
            { status: { notIn: ["closed", "cancelled", "postponed"] } },
          ],
          ...(lastIso !== null && lastId !== null
            ? {
                AND: [
                  {
                    OR: [
                      { publishedAtIso: { lt: lastIso } },
                      { publishedAtIso: lastIso, id: { gt: lastId } },
                    ],
                  },
                ],
              }
            : {}),
        },
        select: RECRUITMENT_CARD_SELECT,
        orderBy: [{ publishedAtIso: "desc" }, { id: "asc" }],
        take: batchSize,
      });
      if (rows.length === 0) break;
      for (const r of rows) {
        if (!isNonRecruitmentNoticeTitle(r.title)) {
          collected.push(mapRowToCandidate(r));
        }
      }
      const tail = rows[rows.length - 1];
      lastIso = tail.publishedAtIso;
      lastId = tail.id;
      if (rows.length < batchSize) break;
    }
    return collected;
  }

  async function fetchDiscoveredNewCandidates() {
    const collected: HomeFeedRecruitmentCandidate[] = [];
    let lastCreated: Date | null = null;
    let lastId: string | null = null;
    for (let page = 0; page < maxPages && collected.length < 15; page++) {
      const rows: Prisma.RecruitmentGetPayload<{
        select: typeof RECRUITMENT_CARD_SELECT;
      }>[] = await prisma.recruitment.findMany({
        where: {
          ...baseWhere,
          publishedAtIso: null,
          OR: [
            { status: null },
            { status: { notIn: ["closed", "cancelled", "postponed"] } },
          ],
          ...(lastCreated !== null && lastId !== null
            ? {
                AND: [
                  {
                    OR: [
                      { createdAt: { lt: lastCreated } },
                      { createdAt: lastCreated, id: { gt: lastId } },
                    ],
                  },
                ],
              }
            : {}),
        },
        select: RECRUITMENT_CARD_SELECT,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: batchSize,
      });
      if (rows.length === 0) break;
      for (const r of rows) {
        if (!isNonRecruitmentNoticeTitle(r.title)) {
          collected.push(mapRowToCandidate(r));
        }
      }
      const tail = rows[rows.length - 1];
      lastCreated = tail.createdAt;
      lastId = tail.id;
      if (rows.length < batchSize) break;
    }
    return collected;
  }

  async function fetchClosingSoonCandidates() {
    const collected: HomeFeedRecruitmentCandidate[] = [];
    let lastDateIso: string | null = null;
    let lastRecId: string | null = null;
    for (let page = 0; page < maxPages && collected.length < 10; page++) {
      const rows: Array<{
        dateIso: string | null;
        recruitmentId: string;
        recruitment: Prisma.RecruitmentGetPayload<{
          select: typeof RECRUITMENT_CARD_SELECT;
        }>;
      }> = await prisma.importantDate.findMany({
        where: {
          kind: "application_close",
          dateIso: { gte: todayIstIso, lte: plus7IstIso },
          recruitment: {
            ...baseWhere,
            OR: [
              { status: null },
              { status: { notIn: ["closed", "cancelled", "postponed", "upcoming"] } },
            ],
          },
          ...(lastDateIso !== null && lastRecId !== null
            ? {
                AND: [
                  {
                    OR: [
                      { dateIso: { gt: lastDateIso } },
                      { dateIso: lastDateIso, recruitmentId: { gt: lastRecId } },
                    ],
                  },
                ],
              }
            : {}),
        },
        select: {
          dateIso: true,
          recruitmentId: true,
          recruitment: { select: RECRUITMENT_CARD_SELECT },
        },
        orderBy: [{ dateIso: "asc" }, { recruitmentId: "asc" }],
        take: batchSize,
      });
      if (rows.length === 0) break;
      for (const d of rows) {
        if (!isNonRecruitmentNoticeTitle(d.recruitment.title)) {
          collected.push(mapRowToCandidate(d.recruitment));
        }
      }
      const tail = rows[rows.length - 1];
      lastDateIso = tail.dateIso;
      lastRecId = tail.recruitmentId;
      if (rows.length < batchSize) break;
    }
    return collected;
  }

  const [newDatedRes, newDiscoveredRes, closingDatesRes, updatesRes, eventsRes, syncRes] =
    await Promise.allSettled([
      fetchDatedNewCandidates(),
      fetchDiscoveredNewCandidates(),
      fetchClosingSoonCandidates(),
      prisma.recruitmentUpdate.findMany({
        where: { category: { not: "new-recruitment" } },
        select: {
          id: true,
          slug: true,
          title: true,
          titleGu: true,
          category: true,
          publishedAt: true,
          sourceUrl: true,
          authority: { select: { code: true } },
          recruitment: { select: { title: true, adNumber: true } },
        },
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
        take: 10,
      }),
      prisma.calendarEvent.findMany({
        where: {
          dateIso: { gte: todayIstIso },
          status: { in: ["confirmed", "tentative"] },
          eventType: { in: ["exam", "admit_card"] },
        },
        select: {
          id: true,
          dateIso: true,
          title: true,
          titleGu: true,
          status: true,
          startTimeIst: true,
          exam: { select: { authority: { select: { code: true } } } },
          recruitment: { select: { authority: { select: { code: true } } } },
        },
        orderBy: [{ dateIso: "asc" }, { id: "asc" }],
        take: 3,
      }),
      prisma.dataSource.findFirst({
        where: { lastSuccessAt: { not: null } },
        orderBy: { lastSuccessAt: "desc" },
        select: { lastSuccessAt: true },
      }),
    ]);

  let newRecruitments: DashboardHomeFeeds["newRecruitments"];
  if (
    newDatedRes.status === "fulfilled" ||
    newDiscoveredRes.status === "fulfilled"
  ) {
    const candidates = [
      ...(newDatedRes.status === "fulfilled" ? newDatedRes.value : []),
      ...(newDiscoveredRes.status === "fulfilled" ? newDiscoveredRes.value : []),
    ];
    const ranked = rankNewRecruitments(candidates, todayIstIso, 5);
    newRecruitments = {
      status: ranked.items.length > 0 ? "ready" : "empty",
      ...ranked,
    };
  } else {
    newRecruitments = { status: "error", items: [], totalCount: 0, hasMore: false };
  }

  let closingSoon: DashboardHomeFeeds["closingSoon"];
  if (closingDatesRes.status === "fulfilled") {
    const selected = selectClosingSoon(closingDatesRes.value, todayIstIso, 3);
    closingSoon = {
      status: selected.items.length > 0 ? "ready" : "empty",
      ...selected,
    };
  } else {
    closingSoon = { status: "error", items: [], totalCount: 0, hasMore: false };
  }

  let latestUpdates: DashboardHomeFeeds["latestUpdates"];
  if (updatesRes.status === "fulfilled") {
    const mapped = updatesRes.value.map((u) => {
      const labels = mapCategoryLabels(u.category);
      const auth =
        u.authority.code === "GPSC_OJAS" ? "GPSC" : u.authority.code;
      return {
        id: u.id,
        slug: u.slug,
        title: u.title,
        titleGu: u.titleGu ?? u.title,
        authority: auth,
        relatedExam: u.recruitment?.title ?? auth,
        publishedLabel: formatIstDisplayDate(
          new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(u.publishedAt),
          "en"
        ),
        adNumber: u.recruitment?.adNumber ?? "",
        typeLabel: labels.en,
        typeLabelGu: labels.gu,
        category: mapCategory(u.category),
        officialUrl: u.sourceUrl,
        publishedAtMs: u.publishedAt.getTime(),
      };
    });
    const selected = selectLatestExamUpdates(mapped, 5).map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      titleGu: item.titleGu,
      authority: item.authority,
      relatedExam: item.relatedExam,
      publishedLabel: item.publishedLabel,
      adNumber: item.adNumber,
      typeLabel: item.typeLabel,
      typeLabelGu: item.typeLabelGu,
      category: item.category,
      officialUrl: item.officialUrl,
    }));
    latestUpdates = {
      status: selected.length > 0 ? "ready" : "empty",
      items: selected,
    };
  } else {
    latestUpdates = { status: "error", items: [] };
  }

  let upcomingExams: DashboardHomeFeeds["upcomingExams"];
  if (eventsRes.status === "fulfilled") {
    const items = eventsRes.value.map((e) => ({
      id: e.id,
      dateIso: e.dateIso,
      dateLabel: formatIstDisplayDate(e.dateIso, "en"),
      dateLabelGu: formatIstDisplayDate(e.dateIso, "gu"),
      title: e.title,
      titleGu: e.titleGu ?? e.title,
      authority:
        e.exam?.authority.code ?? e.recruitment?.authority.code ?? "OTHER",
      status: (e.status === "tentative" ? "tentative" : "confirmed") as
        | "confirmed"
        | "tentative",
      timeIst: e.startTimeIst ?? undefined,
    }));
    upcomingExams = {
      status: items.length > 0 ? "ready" : "empty",
      items,
    };
  } else {
    upcomingExams = { status: "error", items: [] };
  }

  const lastCheckedIst =
    syncRes.status === "fulfilled" && syncRes.value?.lastSuccessAt
      ? new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }).format(syncRes.value.lastSuccessAt)
      : null;

  return {
    todayIstIso,
    lastCheckedIst,
    newRecruitments,
    closingSoon,
    latestUpdates,
    upcomingExams,
  };
}
