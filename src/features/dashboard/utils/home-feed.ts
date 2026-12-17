import { diffDaysIst, formatIstDisplayDate } from "@/lib/dates";

export type PublicationKind = "official" | "discovered" | "unknown";

export interface PublicationInfo {
  kind: PublicationKind;
  isoDay: string | null;
  instantMs: number | null;
  isNew: boolean;
  labelEn: string;
  labelGu: string;
  dateLabelEn: string | null;
  dateLabelGu: string | null;
}

export interface HomeFeedRecruitmentCandidate {
  id: string;
  slug: string;
  title: string;
  titleGu: string;
  authority: string;
  authorityShort: string;
  adNumber: string;
  status: string;
  verificationState: string;
  publishedAtIso: string | null;
  createdAt: Date | string | null;
  applicationStartIso: string | null;
  applicationCloseIso: string | null;
  applicationCloseLabel: string | null;
  vacanciesTotal: number | null;
  qualificationShort: string | null;
  sourceUrl: string;
}

export interface RankedNewRecruitment extends HomeFeedRecruitmentCandidate {
  publication: PublicationInfo;
  daysRemaining: number | null;
}

export interface ClosingSoonRecruitment extends HomeFeedRecruitmentCandidate {
  daysRemaining: number;
  urgent: boolean;
}

const NON_RECRUITMENT_PATTERNS = [
  /\bopt[\s\u2013\u2014-]+out\b/i,
  /\binterview\s+(?:programme|program|schedule|list)\b/i,
  /\bdocument\s+verification\s+(?:list|schedule)\b/i,
  /\bfinal\s+(?:result|select\s+list)\b/i,
  /સ્વૈચ્છિક\s+પરત\s+ખેંચવા/,
];

function isNonRecruitmentTitleFallback(title: string): boolean {
  return NON_RECRUITMENT_PATTERNS.some((re) => re.test(title));
}

function isValidCalendarDay(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function parseStrictIsoDay(
  raw: string | null | undefined
): { isoDay: string; instantMs: number | null; hasTime: boolean } | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  const dateOnly = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    const y = Number(dateOnly[1]);
    const m = Number(dateOnly[2]);
    const d = Number(dateOnly[3]);
    if (!isValidCalendarDay(y, m, d)) return null;
    return { isoDay: trimmed, instantMs: null, hasTime: false };
  }

  const tzIso = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i
  );
  if (!tzIso) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const isoDay = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
  return { isoDay, instantMs: parsed.getTime(), hasTime: true };
}

export function isWithinLastIstDays(
  publishedIsoDay: string,
  todayIstIso: string,
  windowDays = 7
): boolean {
  const diff = diffDaysIst(todayIstIso, publishedIsoDay);
  if (diff === null) return false;
  return diff >= 0 && diff < windowDays;
}

export function resolvePublicationInfo(
  row: { publishedAtIso?: string | null; createdAt?: Date | string | null },
  todayIstIso: string
): PublicationInfo {
  const official = parseStrictIsoDay(row.publishedAtIso);
  if (official) {
    return {
      kind: "official",
      isoDay: official.isoDay,
      instantMs: official.instantMs,
      isNew: isWithinLastIstDays(official.isoDay, todayIstIso, 7),
      labelEn: "Published",
      labelGu: "પ્રકાશિત",
      dateLabelEn: formatIstDisplayDate(official.isoDay, "en"),
      dateLabelGu: formatIstDisplayDate(official.isoDay, "gu"),
    };
  }

  const createdStr =
    row.createdAt instanceof Date
      ? row.createdAt.toISOString()
      : typeof row.createdAt === "string"
        ? row.createdAt
        : null;
  const discovered = parseStrictIsoDay(createdStr);
  if (discovered) {
    return {
      kind: "discovered",
      isoDay: discovered.isoDay,
      instantMs: discovered.instantMs,
      isNew: false,
      labelEn: "Found on ExamAhead",
      labelGu: "ExamAhead પર ઉમેરાયું",
      dateLabelEn: formatIstDisplayDate(discovered.isoDay, "en"),
      dateLabelGu: formatIstDisplayDate(discovered.isoDay, "gu"),
    };
  }

  return {
    kind: "unknown",
    isoDay: null,
    instantMs: null,
    isNew: false,
    labelEn: "Publication date not available",
    labelGu: "પ્રકાશન તારીખ ઉપલબ્ધ નથી",
    dateLabelEn: null,
    dateLabelGu: null,
  };
}

function dedupeKey(item: HomeFeedRecruitmentCandidate): string {
  const ad = item.adNumber.trim().toLowerCase();
  if (ad && ad !== "not announced" && ad !== "n/a") {
    return `${item.authorityShort.toUpperCase()}::${ad}`;
  }
  return item.id;
}

const KIND_PRIORITY: Record<PublicationKind, number> = {
  official: 0,
  discovered: 1,
  unknown: 2,
};

export function rankNewRecruitments(
  candidates: HomeFeedRecruitmentCandidate[],
  todayIstIso: string,
  limit = 5
): { items: RankedNewRecruitment[]; totalCount: number; hasMore: boolean } {
  const seen = new Set<string>();
  const eligible: RankedNewRecruitment[] = [];

  for (const item of candidates) {
    if (
      item.status === "closed" ||
      item.status === "cancelled" ||
      item.status === "postponed"
    ) {
      continue;
    }
    if (isNonRecruitmentTitleFallback(item.title)) continue;

    const closeParsed = parseStrictIsoDay(item.applicationCloseIso);
    const daysRemaining = closeParsed
      ? diffDaysIst(closeParsed.isoDay, todayIstIso)
      : null;
    if (daysRemaining !== null && daysRemaining < 0) continue;

    const publication = resolvePublicationInfo(item, todayIstIso);
    eligible.push({ ...item, publication, daysRemaining });
  }

  eligible.sort((a, b) => {
    const aKnown = a.publication.isoDay !== null;
    const bKnown = b.publication.isoDay !== null;
    if (aKnown !== bKnown) return aKnown ? -1 : 1;

    const dayA = a.publication.isoDay ?? "";
    const dayB = b.publication.isoDay ?? "";
    if (dayA !== dayB) return dayB.localeCompare(dayA);

    const kindDiff =
      KIND_PRIORITY[a.publication.kind] - KIND_PRIORITY[b.publication.kind];
    if (kindDiff !== 0) return kindDiff;

    const msA = a.publication.instantMs ?? 0;
    const msB = b.publication.instantMs ?? 0;
    if (msA !== msB) return msB - msA;

    return a.id.localeCompare(b.id);
  });

  const deduped: RankedNewRecruitment[] = [];
  for (const item of eligible) {
    const key = dedupeKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }

  return {
    items: deduped.slice(0, limit),
    totalCount: deduped.length,
    hasMore: deduped.length > limit,
  };
}

export function selectClosingSoon(
  candidates: HomeFeedRecruitmentCandidate[],
  todayIstIso: string,
  limit = 3
): { items: ClosingSoonRecruitment[]; totalCount: number; hasMore: boolean } {
  const seen = new Set<string>();
  const eligible: ClosingSoonRecruitment[] = [];

  for (const item of candidates) {
    if (
      item.status === "closed" ||
      item.status === "cancelled" ||
      item.status === "postponed" ||
      item.status === "upcoming"
    ) {
      continue;
    }
    if (isNonRecruitmentTitleFallback(item.title)) continue;

    const startParsed = parseStrictIsoDay(item.applicationStartIso);
    if (startParsed && startParsed.isoDay > todayIstIso) continue;

    const closeParsed = parseStrictIsoDay(item.applicationCloseIso);
    if (!closeParsed) continue;

    const daysRemaining = diffDaysIst(closeParsed.isoDay, todayIstIso);
    if (daysRemaining === null || daysRemaining < 0 || daysRemaining > 7) {
      continue;
    }

    eligible.push({
      ...item,
      daysRemaining,
      urgent: daysRemaining <= 1,
    });
  }

  eligible.sort((a, b) => {
    if (a.daysRemaining !== b.daysRemaining) {
      return a.daysRemaining - b.daysRemaining;
    }
    return a.id.localeCompare(b.id);
  });

  const deduped: ClosingSoonRecruitment[] = [];
  for (const item of eligible) {
    const key = dedupeKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }

  return {
    items: deduped.slice(0, limit),
    totalCount: deduped.length,
    hasMore: deduped.length > limit,
  };
}

export function selectLatestExamUpdates<
  T extends { id: string; category: string; publishedAtMs?: number },
>(updates: T[], limit = 5): T[] {
  return updates
    .filter(
      (u) =>
        u.category !== "new_recruitment" && u.category !== "new-recruitment"
    )
    .sort((a, b) => {
      const timeDiff = (b.publishedAtMs ?? 0) - (a.publishedAtMs ?? 0);
      if (timeDiff !== 0) return timeDiff;
      return a.id.localeCompare(b.id);
    })
    .slice(0, limit);
}
