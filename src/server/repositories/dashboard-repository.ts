import { Prisma } from "@prisma/client";
import { formatIstDisplayDate, getTodayIstIso } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import type {
  DashboardFeedTab,
  DashboardHomeFeeds,
  DashboardListRow,
  DashboardRecruitmentQueryResult,
} from "@/features/dashboard/types";
export type {
  DashboardFeedTab,
  DashboardListRow,
  DashboardRecruitmentQueryResult,
};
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
import { isEmergencyUnpublished } from "@/server/repositories/recruitment-repository";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";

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
      ? new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(new Date(`${close.dateIso}T00:00:00Z`))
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
  fieldEvidenceJson: true,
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
        if (
          !isNonRecruitmentNoticeTitle(r.title) &&
          !isEmergencyUnpublished(r.fieldEvidenceJson) &&
          !isSourceRestrictedFromPublicApi(r.authority?.code ?? "")
        ) {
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
        if (
          !isNonRecruitmentNoticeTitle(r.title) &&
          !isEmergencyUnpublished(r.fieldEvidenceJson) &&
          !isSourceRestrictedFromPublicApi(r.authority?.code ?? "")
        ) {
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
        if (
          !isNonRecruitmentNoticeTitle(d.recruitment.title) &&
          !isEmergencyUnpublished(d.recruitment.fieldEvidenceJson) &&
          !isSourceRestrictedFromPublicApi(d.recruitment.authority?.code ?? "")
        ) {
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
    const mapped = updatesRes.value
      .filter((u) => !isSourceRestrictedFromPublicApi(u.authority.code))
      .map((u) => {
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
    const items = eventsRes.value
      .filter((e) => {
        const auth =
          e.exam?.authority.code ?? e.recruitment?.authority.code ?? "OTHER";
        return !isSourceRestrictedFromPublicApi(auth);
      })
      .map((e) => ({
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

function formatDayMonthParts(
  isoDay: string | null,
  createdAt: Date | null
): {
  kind: "official" | "discovered" | "unknown";
  isoDay: string | null;
  day: string;
  month: string;
  displayEn: string;
} {
  if (isoDay) {
    const dt = new Date(`${isoDay}T00:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      const day = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
      }).format(dt);
      const month = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        month: "short",
      })
        .format(dt)
        .toUpperCase();
      return {
        kind: "official",
        isoDay,
        day,
        month,
        displayEn: formatIstDisplayDate(isoDay, "en"),
      };
    }
  }
  if (createdAt) {
    return {
      kind: "discovered",
      isoDay: null,
      day: "—",
      month: "FOUND",
      displayEn: `Indexed ${new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
      }).format(createdAt)}`,
    };
  }
  return {
    kind: "unknown",
    isoDay: null,
    day: "—",
    month: "DATE",
    displayEn: "Publication date pending",
  };
}

function buildAuthorityWhere(authority: string): Prisma.RecruitmentWhereInput {
  const norm = authority.trim().toUpperCase();
  if (!norm || norm === "ALL") return {};
  if (norm === "GPSC") {
    return { authority: { code: { in: ["GPSC", "GPSC_OJAS"] } } };
  }
  if (norm === "OTHER") {
    return {
      authority: { code: { notIn: ["GPSC", "GPSC_OJAS", "GSSSB", "GPSSB"] } },
    };
  }
  return { authority: { code: norm } };
}

function buildSearchWhere(q: string): Prisma.RecruitmentWhereInput {
  const trimmed = q.trim();
  if (!trimmed) return {};
  return {
    OR: [
      { title: { contains: trimmed, mode: "insensitive" } },
      { titleGu: { contains: trimmed, mode: "insensitive" } },
      { adNumber: { contains: trimmed, mode: "insensitive" } },
      { department: { contains: trimmed, mode: "insensitive" } },
      { departmentGu: { contains: trimmed, mode: "insensitive" } },
      { authority: { name: { contains: trimmed, mode: "insensitive" } } },
      { authority: { code: { contains: trimmed, mode: "insensitive" } } },
    ],
  };
}

function buildQualificationWhere(qualification: string): Prisma.RecruitmentWhereInput {
  switch (qualification) {
    case "engineering":
      return {
        eligibilityRule: {
          is: {
            OR: [
              { educationSummary: { contains: "B.E", mode: "insensitive" } },
              { educationSummary: { contains: "B.Tech", mode: "insensitive" } },
              { educationSummary: { contains: "Engineer", mode: "insensitive" } },
            ],
          },
        },
      };
    case "postgraduate":
      return {
        eligibilityRule: {
          is: {
            OR: [
              { educationSummary: { contains: "Postgraduate", mode: "insensitive" } },
              { educationSummary: { contains: "Master", mode: "insensitive" } },
            ],
          },
        },
      };
    case "graduate":
      return {
        eligibilityRule: {
          is: {
            OR: [
              { educationSummary: { contains: "Bachelor", mode: "insensitive" } },
              { educationSummary: { contains: "Graduate", mode: "insensitive" } },
              { educationSummary: { contains: "Degree", mode: "insensitive" } },
            ],
          },
        },
      };
    case "school":
      return {
        eligibilityRule: {
          is: {
            OR: [
              { educationSummary: { contains: "12th", mode: "insensitive" } },
              { educationSummary: { contains: "10th", mode: "insensitive" } },
              { educationSummary: { contains: "Diploma", mode: "insensitive" } },
            ],
          },
        },
      };
    default:
      return {};
  }
}

export async function queryDashboardRecruitments(options: {
  tab?: DashboardFeedTab;
  q?: string;
  authority?: string;
  qualification?: string;
  statusFilter?: "open" | "all" | "closed";
  sort?: "newest" | "closing_soon" | "vacancies";
  offset?: number;
  limit?: number;
  userId?: string | null;
  now?: Date;
}): Promise<DashboardRecruitmentQueryResult> {
  const tab: DashboardFeedTab = options.tab ?? "latest";
  const q = options.q ?? "";
  const authority = options.authority ?? "ALL";
  const qualification = options.qualification ?? "ALL";
  const statusFilter = options.statusFilter ?? "open";
  const sort = options.sort ?? "newest";
  const offset = Math.max(0, options.offset ?? 0);
  const limit = Math.min(50, Math.max(1, options.limit ?? 20));
  const now = options.now ?? new Date();
  const todayIstIso = getTodayIstIso(now);

  if (!isDatabaseConfigured()) {
    return {
      status: "error",
      tab,
      items: [],
      hasMore: false,
      closingSoonCount: 0,
      savedIds: [],
      todayIstIso,
    };
  }

  let savedIds: string[] = [];
  if (options.userId) {
    const savedRows = await prisma.savedResource.findMany({
      where: { userId: options.userId, resourceType: "job" },
      select: { resourceId: true },
      orderBy: { createdAt: "desc" },
    });
    savedIds = savedRows.map((r) => r.resourceId);
  }

  const baseWhere: Prisma.RecruitmentWhereInput = {
    verificationState: { in: ["VERIFIED", "NEEDS_REVIEW", "PENDING"] },
    NOT: NON_RECRUITMENT_TITLE_TERMS.map((term) => ({
      title: { contains: term, mode: "insensitive" as const },
    })),
    ...buildAuthorityWhere(authority),
    ...buildQualificationWhere(qualification),
    ...buildSearchWhere(q),
    ...(statusFilter === "closed"
      ? {
          OR: [
            { status: { in: ["closed", "cancelled", "postponed"] } },
            {
              importantDates: {
                some: { kind: "application_close", dateIso: { lt: todayIstIso } },
              },
            },
          ],
        }
      : statusFilter === "open"
        ? {
            AND: [
              {
                OR: [
                  { status: null },
                  { status: { notIn: ["closed", "cancelled", "postponed"] } },
                ],
              },
              {
                NOT: {
                  importantDates: {
                    some: { kind: "application_close", dateIso: { lt: todayIstIso } },
                  },
                },
              },
            ],
          }
        : {}),
  };

  const detailSelect = {
    ...RECRUITMENT_CARD_SELECT,
    importantDates: {
      where: {
        kind: {
          in: ["application_start", "application_close", "fee_deadline", "fee_last_date"],
        },
      },
      select: { kind: true, dateIso: true, dateLabel: true },
    },
  } satisfies Prisma.RecruitmentSelect;

  const plus7IstIso = addDaysToIsoDay(todayIstIso, 7);
  const closingSoonCount = await prisma.recruitment.count({
    where: {
      verificationState: { in: ["VERIFIED", "NEEDS_REVIEW", "PENDING"] },
      OR: [
        { status: null },
        { status: { notIn: ["closed", "cancelled", "postponed"] } },
      ],
      importantDates: {
        some: {
          kind: "application_close",
          dateIso: { gte: todayIstIso, lte: plus7IstIso },
        },
      },
    },
  });

  if (tab === "saved") {
    if (!options.userId) {
      return {
        status: "unauthenticated",
        tab,
        items: [],
        hasMore: false,
        closingSoonCount,
        savedIds: [],
        todayIstIso,
      };
    }
    if (savedIds.length === 0) {
      return {
        status: "empty",
        tab,
        items: [],
        hasMore: false,
        closingSoonCount,
        savedIds,
        todayIstIso,
      };
    }
    const rows = await prisma.recruitment.findMany({
      where: { ...baseWhere, id: { in: savedIds } },
      select: detailSelect,
      orderBy: [{ publishedAtIso: "desc" }, { createdAt: "desc" }, { id: "asc" }],
      skip: offset,
      take: limit + 1,
    });
    const hasMore = rows.length > limit;
    const sliced = rows
      .slice(0, limit)
      .filter(
        (r) =>
          !isNonRecruitmentNoticeTitle(r.title) &&
          !isSourceRestrictedFromPublicApi(r.authority?.code ?? "") &&
          !isEmergencyUnpublished(r.fieldEvidenceJson)
      );
    const items = sliced.map((r) => toDashboardListRow(r, todayIstIso));
    return {
      status: items.length > 0 ? "ready" : "empty",
      tab,
      items,
      hasMore,
      closingSoonCount,
      savedIds,
      todayIstIso,
    };
  }

  if (tab === "closing_soon") {
    const rows = await prisma.recruitment.findMany({
      where: {
        ...baseWhere,
        OR: [
          { status: null },
          { status: { notIn: ["closed", "cancelled", "postponed"] } },
        ],
        importantDates: {
          some: {
            kind: "application_close",
            dateIso: { gte: todayIstIso },
          },
        },
      },
      select: detailSelect,
      take: 250,
    });

    const filtered = rows
      .filter(
        (r) =>
          !isNonRecruitmentNoticeTitle(r.title) &&
          !isSourceRestrictedFromPublicApi(r.authority?.code ?? "") &&
          !isEmergencyUnpublished(r.fieldEvidenceJson)
      )
      .map((r) => toDashboardListRow(r, todayIstIso))
      .filter((r) => r.daysRemaining !== null && r.daysRemaining >= 0)
      .sort((a, b) => {
        const dA = a.daysRemaining ?? 9999;
        const dB = b.daysRemaining ?? 9999;
        if (dA !== dB) return dA - dB;
        return a.id.localeCompare(b.id);
      });

    const pageItems = filtered.slice(offset, offset + limit);
    return {
      status: pageItems.length > 0 ? "ready" : "empty",
      tab,
      items: pageItems,
      hasMore: offset + limit < filtered.length,
      closingSoonCount,
      savedIds,
      todayIstIso,
    };
  }

  // Default: "latest" — newest official publication first, discovered fallback after dated
  const targetCount = offset + limit + 1;
  const batchSize = 50;
  const maxPages = 12;
  const seenKeys = new Set<string>();
  const collected: DashboardListRow[] = [];

  async function collectOrdered(dated: boolean) {
    let lastCursor: string | Date | null = null;
    let lastId: string | null = null;
    for (
      let page = 0;
      page < maxPages && collected.length < targetCount;
      page++
    ) {
      const rows: Prisma.RecruitmentGetPayload<{
        select: typeof detailSelect;
      }>[] = await prisma.recruitment.findMany({
        where: {
          ...baseWhere,
          publishedAtIso: dated ? { not: null } : null,
          OR: [
            { status: null },
            { status: { notIn: ["closed", "cancelled", "postponed"] } },
          ],
          ...(lastCursor !== null && lastId !== null
            ? dated
              ? {
                  AND: [
                    {
                      OR: [
                        { publishedAtIso: { lt: lastCursor as string } },
                        { publishedAtIso: lastCursor as string, id: { gt: lastId } },
                      ],
                    },
                  ],
                }
              : {
                  AND: [
                    {
                      OR: [
                        { createdAt: { lt: lastCursor as Date } },
                        { createdAt: lastCursor as Date, id: { gt: lastId } },
                      ],
                    },
                  ],
                }
            : {}),
        },
        select: detailSelect,
        orderBy: dated
          ? [{ publishedAtIso: "desc" }, { id: "asc" }]
          : [{ createdAt: "desc" }, { id: "asc" }],
        take: batchSize,
      });
      if (rows.length === 0) break;
      for (const r of rows) {
        if (
          isNonRecruitmentNoticeTitle(r.title) ||
          isEmergencyUnpublished(r.fieldEvidenceJson) ||
          isSourceRestrictedFromPublicApi(r.authority?.code ?? "")
        ) {
          continue;
        }
        const dedupKey = `${(r.authority?.code ?? "OTHER").toUpperCase()}::${r.adNumber.trim().toLowerCase()}`;
        if (seenKeys.has(dedupKey)) continue;
        seenKeys.add(dedupKey);
        collected.push(toDashboardListRow(r, todayIstIso));
      }
      const tail = rows[rows.length - 1];
      lastCursor = dated ? tail.publishedAtIso : tail.createdAt;
      lastId = tail.id;
      if (rows.length < batchSize) break;
    }
  }

  await collectOrdered(true);
  if (collected.length < targetCount) {
    await collectOrdered(false);
  }

  if (sort === "closing_soon") {
    collected.sort((a, b) => {
      const dA = a.daysRemaining !== null && a.daysRemaining >= 0 ? a.daysRemaining : 99999;
      const dB = b.daysRemaining !== null && b.daysRemaining >= 0 ? b.daysRemaining : 99999;
      return dA - dB;
    });
  } else if (sort === "vacancies") {
    collected.sort((a, b) => (b.vacanciesTotal ?? -1) - (a.vacanciesTotal ?? -1));
  }
  const sortedPageItems = collected.slice(offset, offset + limit);
  return {
    status: sortedPageItems.length > 0 ? "ready" : "empty",
    tab,
    items: sortedPageItems,
    hasMore: collected.length > offset + limit,
    closingSoonCount,
    savedIds,
    todayIstIso,
  };
}

function toDashboardListRow(
  row: {
    id: string;
    slug: string;
    title: string;
    titleGu: string | null;
    adNumber: string;
    publishedAtIso: string | null;
    createdAt: Date;
    sourceUrl: string;
    authority: { code: string; name: string } | null;
    vacancy: { total: number } | null;
    importantDates: Array<{
      kind: string;
      dateIso: string | null;
      dateLabel: string | null;
    }>;
  },
  todayIstIso: string
): DashboardListRow {
  const close = row.importantDates.find((d) => d.kind === "application_close");
  const fee = row.importantDates.find(
    (d) => d.kind === "fee_deadline" || d.kind === "fee_last_date"
  );
  const authorityShort =
    row.authority?.code === "GPSC_OJAS"
      ? "GPSC"
      : row.authority?.code ?? "OTHER";
  const pub = formatDayMonthParts(row.publishedAtIso, row.createdAt);

  let daysRemaining: number | null = null;
  if (close?.dateIso) {
    const startMs = Date.parse(`${todayIstIso}T00:00:00Z`);
    const endMs = Date.parse(`${close.dateIso}T00:00:00Z`);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs)) {
      daysRemaining = Math.round((endMs - startMs) / 86_400_000);
    }
  }

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    titleGu: row.titleGu ?? row.title,
    authority: row.authority?.name ?? authorityShort,
    authorityShort,
    adNumber: row.adNumber,
    vacanciesTotal: row.vacancy?.total ?? null,
    publishedKind: pub.kind,
    publishedIsoDay: pub.isoDay,
    publishedDayLabel: pub.day,
    publishedMonthLabel: pub.month,
    publishedDisplayEn: pub.displayEn,
    applicationCloseIso: close?.dateIso ?? null,
    applicationCloseLabel: close?.dateIso
      ? new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(new Date(`${close.dateIso}T00:00:00Z`))
      : close?.dateLabel ?? null,
    feeDeadlineLabel: fee?.dateIso
      ? formatIstDisplayDate(fee.dateIso, "en")
      : fee?.dateLabel ?? null,
    daysRemaining,
    urgent: daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 7,
    sourceUrl: row.sourceUrl,
  };
}
