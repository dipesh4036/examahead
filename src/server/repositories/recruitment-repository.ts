import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  isNonRecruitmentNoticeTitle,
  NON_RECRUITMENT_TITLE_TERMS,
} from "@/server/validation/notice-filter";
import { isDatabaseConfigured } from "@/lib/env";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";
import {
  DEFAULT_JOB_FILTERS,
  JOBS_PAGE_SIZE,
  type JobFilterState,
} from "@/features/jobs/query";
import { filterAndSortJobs } from "@/features/jobs/utils/filter-jobs";
import {
  DEFAULT_UPDATE_FILTERS,
  UPDATES_PAGE_SIZE,
  type UpdateFilterState,
} from "@/features/updates/query";
import {
  EXAMS_PAGE_SIZE,
  PAPERS_PAGE_SIZE,
  SYLLABUS_PAGE_SIZE,
  type DirectoryFilterState,
  type PapersFilterState,
} from "@/features/preparation/query";
import { getTodayIstIso } from "@/lib/dates";

export function isEmergencyUnpublished(fieldEvidenceJson: unknown): boolean {
  if (!fieldEvidenceJson || typeof fieldEvidenceJson !== "object" || Array.isArray(fieldEvidenceJson)) {
    return false;
  }
  const unpublish = (fieldEvidenceJson as Record<string, unknown>)._unpublish;
  return Boolean(
    unpublish &&
      typeof unpublish === "object" &&
      (unpublish as Record<string, unknown>).unpublished === true
  );
}

export async function listVerifiedRecruitments(params?: {
  authorityCode?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  if (!isDatabaseConfigured()) {
  return {
      configured: false,
      items: [],
      total: 0,
    };
  }

  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params?.pageSize ?? 20));

  const where = {
    verificationState: { in: ["VERIFIED" as const, "NEEDS_REVIEW" as const] },
    ...(params?.authorityCode && params.authorityCode !== "all"
      ? { authority: { code: params.authorityCode } }
      : {}),
    ...(params?.search
      ? {
          OR: [
            { title: { contains: params.search, mode: "insensitive" as const } },
            { adNumber: { contains: params.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.recruitment.findMany({
      where,
      include: {
        authority: true,
        vacancy: true,
        salary: true,
        eligibilityRule: true,
        importantDates: true,
      },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.recruitment.count({ where }),
  ]);

  const visibleItems = items.filter(
    (r) =>
      !isSourceRestrictedFromPublicApi(r.authority.code) &&
      !isEmergencyUnpublished(r.fieldEvidenceJson) &&
      !isNonRecruitmentNoticeTitle(r.title)
  );

  return { configured: true, items: visibleItems, total };
}

export async function getDataHealthSnapshot() {
  if (!isDatabaseConfigured()) {
  return {
      configured: false,
      sources: [],
      recentRuns: [],
      pendingVerification: [],
      failedExtractions: [],
      openIssues: [],
    };
  }

  const [
    sources,
    recentRuns,
    pendingVerification,
    failedExtractions,
    openIssues,
  ] = await Promise.all([
    prisma.dataSource.findMany({ orderBy: [{ priority: "asc" }, { code: "asc" }] }),
    prisma.scrapeRun.findMany({
      include: { source: { select: { code: true, name: true } } },
      orderBy: { startedAt: "desc" },
      take: 15,
    }),
    prisma.recruitment.findMany({
      where: {
        verificationState: { in: ["PENDING", "NEEDS_REVIEW"] },
      },
      select: {
        id: true,
        title: true,
        adNumber: true,
        verificationState: true,
        sourceUrl: true,
        pdfPageEvidence: true,
        fieldEvidenceJson: true,
        updatedAt: true,
        authority: { select: { code: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
    }),
    prisma.extractionJob.findMany({
      where: { status: "failed" },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.verificationIssue.findMany({
      where: { resolved: false },
      include: { recruitment: { select: { title: true, adNumber: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return {
    configured: true,
    sources,
    recentRuns,
    pendingVerification,
    failedExtractions,
    openIssues,
  };
}

import { evaluateCandidateEligibility } from "@/features/eligibility/engine";
import type {
  CandidateEligibilityInput,
  QualificationLevel,
  ReservationCategory,
} from "@/features/eligibility/types";
import type {
  DateCertainty,
  DatedMilestone,
  EmploymentType,
  JobClass,
  Recruitment as FrontendRecruitment,
  VerificationStatus,
} from "@/features/jobs/types";
import type {
  CorrigendumDiff,
  RecruitmentUpdate as FrontendUpdate,
  UpdateCategorySlug,
} from "@/features/updates/types";
import type {
  CalendarEventStatus,
  CalendarEventType,
  ExamCalendarEvent as FrontendCalendarEvent,
} from "@/features/calendar/types";
import type {
  ExamHub as FrontendExamHub,
  ExamSyllabus as FrontendSyllabus,
  QuestionPaper as FrontendQuestionPaper,
} from "@/features/preparation/types";
import type { RecruitmentStatus } from "@/lib/domain-types";

type AuthorityShort = "GPSC" | "GSSSB" | "GPSSB" | "GHC" | "GPRB";

function toAuthorityShort(code: string): AuthorityShort {
  const upper = code.toUpperCase();
  if (upper.startsWith("GPSC")) return "GPSC";
  if (upper === "GSSSB") return "GSSSB";
  if (upper === "GPSSB") return "GPSSB";
  if (upper === "GHC") return "GHC";
  if (upper === "GPRB") return "GPRB";
  return "GSSSB";
}

function toVerificationStatus(state: string): VerificationStatus {
  if (state === "VERIFIED") return "verified";
  if (state === "NEEDS_REVIEW") return "needs_review";
  return "extracted";
}

function toDateCertainty(c?: string | null): DateCertainty {
  if (c === "confirmed" || c === "tentative" || c === "unannounced") return c;
  return "unannounced";
}

function getIstTodayIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function computeDaysRemaining(dateIso: string | null | undefined): number | null {
  if (!dateIso || !/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return null;
  const todayIso = getIstTodayIso();
  const target = new Date(`${dateIso}T00:00:00Z`).getTime();
  const today = new Date(`${todayIso}T00:00:00Z`).getTime();
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function deriveIstRecruitmentStatus(
  explicitStatus: string | null | undefined,
  appStartIso: string | null | undefined,
  appCloseIso: string | null | undefined,
  daysRemaining: number | null,
): RecruitmentStatus {
  if (
    explicitStatus === "postponed" ||
    explicitStatus === "cancelled" ||
    explicitStatus === "closed"
  ) {
    return explicitStatus;
  }
  const todayIso = getIstTodayIso();
  if (appStartIso && /^\d{4}-\d{2}-\d{2}$/.test(appStartIso) && appStartIso > todayIso) {
    return "upcoming";
  }
  if (appCloseIso && /^\d{4}-\d{2}-\d{2}$/.test(appCloseIso)) {
    if (appCloseIso < todayIso) return "closed";
    if (daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 5) {
      return "closing_soon";
    }
    return "open";
  }
  // Unknown deadlines must not imply "open" status
  return "upcoming";
}

function formatDateLabel(iso: Date | string | null | undefined): string {
  if (!iso) return "Not announced";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function mapQualificationCategory(
  summary: string | undefined,
): FrontendRecruitment["qualificationCategory"] {
  if (!summary || summary === "Verify official notification PDF") return null;
  const lower = summary.toLowerCase();
  if (lower.includes("engineer") || lower.includes("b.e") || lower.includes("b.tech")) {
    return "engineering";
  }
  if (lower.includes("master") || lower.includes("post") || lower.includes("m.sc")) {
    return "postgraduate";
  }
  if (lower.includes("12th") || lower.includes("hsc") || lower.includes("10th")) {
    return "12th";
  }
  if (lower.includes("bachelor") || lower.includes("degree") || lower.includes("graduate")) {
    return "graduate";
  }
  return null;
}

type RecruitmentWithRelations = Prisma.RecruitmentGetPayload<{
  include: {
    authority: true;
    vacancy: true;
    salary: true;
    applicationFee: true;
    eligibilityRule: true;
    importantDates: true;
    documents: true;
    updates: true;
  };
}>;

function mapDbRecruitmentToFrontend(
  row: RecruitmentWithRelations & {
    exams?: Array<{
      stages: Array<{
        name: string;
        totalMarks: number | null;
        duration: string | null;
        negativeMarking: string | null;
      }>;
      syllabi: Array<{
        title: string;
      }>;
    }>;
  },
  candidateInput?: CandidateEligibilityInput | null,
): FrontendRecruitment {
  const authorityShort = toAuthorityShort(row.authority?.code ?? "GSSSB");
  const verificationStatus = toVerificationStatus(row.verificationState ?? "PENDING");
  const findDate = (...kinds: string[]): DatedMilestone & { dateIso?: string | null } => {
    const match = (row.importantDates ?? []).find(
      (d) => kinds.includes(d.kind),
    );
    if (!match) return { label: null, certainty: "unannounced", dateIso: null };
    return {
      label: match.dateLabel ?? (match.dateIso ? formatDateLabel(match.dateIso) : null),
      certainty: toDateCertainty(match.certainty),
      dateIso: match.dateIso ?? null,
    };
  };

  const appStart = findDate("application_start");
  const appClose = findDate("application_close");
  const feeDate = findDate("fee_deadline", "fee_last_date");
  const admitDate = findDate("admit_card");
  const examDate = findDate("exam", "exam_date");
  const resultDate = findDate("result", "result_date");

  const deadlineIso = appClose.dateIso ?? null;
  const daysRemaining = appClose.dateIso ? computeDaysRemaining(appClose.dateIso) : null;

  const jobClassNum =
    row.jobClass !== null && [1, 2, 3, 4].includes(row.jobClass)
      ? (row.jobClass as JobClass)
      : null;
  const employmentType: EmploymentType | null =
    row.employmentType === "contractual" || row.employmentType === "permanent"
      ? row.employmentType
      : null;

  const eduSummary =
    row.eligibilityRule?.educationSummary ?? "Verify official notification PDF";

  const evaluated = candidateInput
    ? evaluateCandidateEligibility(candidateInput, {
        cutoffDateIso:
          row.eligibilityRule?.ageCutoffDateIso ??
          (row.verificationState === "VERIFIED"
            ? row.eligibilityRule?.cutoffDateIso
            : null) ??
          null,
        minAge: row.eligibilityRule?.minAge ?? null,
        maxAgeGeneral: row.eligibilityRule?.maxAgeGeneral ?? null,
        reservedAgeRelaxationYears:
          row.eligibilityRule?.reservedRelaxation ?? null,
        categoryRelaxationYears:
          (row.eligibilityRule?.categoryRelaxationJson as Partial<
            Record<ReservationCategory, number | null>
          > | null) ?? undefined,
        maxAgeCap: row.eligibilityRule?.maxAgeCap ?? null,
        allowedGenders:
          (row.eligibilityRule?.allowedGenders ?? []).filter((g): g is "male" | "female" | "other" =>
            ["male", "female", "other"].includes(g),
          ),
        requiredQualification: (["10th", "12th", "graduate", "postgraduate"].includes(
          row.eligibilityRule?.requiredLevel ?? "",
        )
          ? row.eligibilityRule!.requiredLevel
          : null) as QualificationLevel | null,
        requiredSpecializations: row.eligibilityRule?.requiredSpecializations ?? [],
        minExperienceYears: row.eligibilityRule?.minExperienceYears ?? null,
        domicileRequired: row.eligibilityRule?.domicileRequired ?? null,
        requiredCertifications: row.eligibilityRule?.requiredCertifications ?? [],
        physicalMedicalReq: row.eligibilityRule?.physicalMedicalReq ?? null,
        languageReq: row.eligibilityRule?.languageReq ?? null,
        mandatoryRulesVerified: row.verificationState === "VERIFIED",
      })
    : null;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    titleGu: row.titleGu ?? row.title,
    authority: row.authority?.name ?? authorityShort,
    authorityShort,
    department: row.department ?? row.authority?.name ?? "Government of Gujarat",
    departmentGu: row.departmentGu ?? row.department ?? "ગુજરાત સરકાર",
    adNumber: row.adNumber,
    jobClass: jobClassNum,
    employmentType,
    status: deriveIstRecruitmentStatus(
      row.status,
      appStart.dateIso,
      appClose.dateIso,
      daysRemaining,
    ),
    verificationStatus,
    sourceUrl: row.sourceUrl,
    pdfPageEvidence: row.pdfPageEvidence ?? null,
    publishedIso: row.publishedAtIso ?? "",
    description:
      row.description ??
      `Official recruitment notice (${row.adNumber}) published by ${row.authority?.name ?? authorityShort}.`,
    descriptionGu:
      row.titleGu ??
      row.description ??
      `${authorityShort} દ્વારા પ્રસિદ્ધ કરાયેલ સત્તાવાર ભરતી જાહેરાત (${row.adNumber}).`,
    qualificationShort: eduSummary,
    qualificationShortGu: eduSummary,
    qualificationCategory: mapQualificationCategory(eduSummary),
    experienceRequiredFlag: (row.eligibilityRule?.minExperienceYears ?? 0) > 0,
    vacancies: {
      total: row.vacancy?.total ?? null,
      general: row.vacancy?.general ?? null,
      ews: row.vacancy?.ews ?? null,
      sebc: row.vacancy?.sebc ?? null,
      sc: row.vacancy?.sc ?? null,
      st: row.vacancy?.st ?? null,
      womenReservationNote: row.vacancy?.womenNote ?? null,
      pwdReservationNote: row.vacancy?.pwdNote ?? null,
      exServicemenNote: row.vacancy?.exServicemenNote ?? null,
    },
    salary: {
      displayLabel: row.salary?.displayLabel ?? "As per official notification",
      monthlyNumericMin: row.salary?.monthlyMin ?? null,
      fixedPayPeriod: row.salary?.fixedPayPeriod ?? null,
      regularPayScale: row.salary?.regularPayScale ?? null,
    },
    fees: {
      generalFee: row.applicationFee?.generalFee ?? "Refer official notification",
      reservedFee: row.applicationFee?.reservedFee ?? "Refer official notification",
      refundPolicy: row.applicationFee?.refundPolicy ?? "As per authority rules",
    },
    eligibility: {
      overallStatus: evaluated?.overallStatus ?? "needs_verification",
      educationSummary: eduSummary,
      educationSummaryGu: eduSummary,
      ageMin: row.eligibilityRule?.minAge ?? null,
      ageMaxGeneral: row.eligibilityRule?.maxAgeGeneral ?? null,
      ageRelaxationNote: row.eligibilityRule?.reservedRelaxation
        ? `+${row.eligibilityRule.reservedRelaxation} years relaxation as per Gujarat Govt rules`
        : "As per official notification",
      ageRelaxationNoteGu: "સત્તાવાર જાહેરાત મુજબ વય મર્યાદામાં છૂટછાટ",
      experienceRequired: row.eligibilityRule?.minExperienceYears
        ? `${row.eligibilityRule.minExperienceYears} year(s)`
        : null,
      computerLanguageReq: row.eligibilityRule?.computerLanguageReq ?? null,
      physicalMedicalReq: row.eligibilityRule?.physicalMedicalReq ?? null,
      checks: (evaluated?.checks ?? []).map((c, idx) => ({
        id: `chk-${idx}`,
        criterion: c.criterion,
        criterionGu: c.criterion,
        requirement: eduSummary,
        requirementGu: eduSummary,
        userValue: null,
        status: c.status,
        reason: c.reason,
        reasonGu: c.reason,
        pdfPageRef: row.pdfPageEvidence ?? null,
      })),
    },
    dates: {
      applicationStart: { label: appStart.label, certainty: appStart.certainty },
      applicationDeadline: { label: appClose.label, certainty: appClose.certainty },
      applicationDeadlineIso: deadlineIso,
      daysRemaining,
      feeDeadline: { label: feeDate.label, certainty: feeDate.certainty },
      admitCardDate: { label: admitDate.label, certainty: admitDate.certainty },
      examDate: { label: examDate.label, certainty: examDate.certainty },
      resultDate: { label: resultDate.label, certainty: resultDate.certainty },
    },
    selectionStages: (row.exams ?? []).flatMap((e) => e.stages.map((s) => s.name)),
    examPattern: (row.exams ?? []).flatMap((e) =>
      e.stages.map((s) => ({
        stageName: s.name,
        paperTitle: s.name,
        totalMarks: s.totalMarks,
        duration: s.duration,
        negativeMarking: s.negativeMarking,
      }))
    ),
    syllabusTopics: (row.exams ?? []).flatMap((e) => e.syllabi.map((s) => s.title)),
    pyqReference: null,
    requiredChecklist: [],
    documents: (row.documents ?? []).map(
      (doc: {
        id: string;
        kind: string;
        title: string;
        publishedDate: string | null;
        pageRef: string | null;
        url: string;
        verificationState: string;
      }) => ({
        id: doc.id,
        kind:
          doc.kind === "corrigendum" || doc.kind === "syllabus" || doc.kind === "portal"
            ? doc.kind
            : "notification",
        title: doc.title,
        titleGu: doc.title,
        authority: authorityShort,
        publishedDate: doc.publishedDate,
        pageRef: doc.pageRef,
        url: doc.url,
        verificationStatus: toVerificationStatus(doc.verificationState),
      }),
    ),
    updates: (row.updates ?? []).map(
      (upd: {
        id: string;
        publishedAt: Date;
        category: string;
        title: string;
        titleGu: string | null;
      }) => ({
        id: upd.id,
        date: formatDateLabel(upd.publishedAt),
        type:
          upd.category === "corrigendum"
            ? "Corrigendum"
            : upd.category === "admit-cards"
              ? "Admit Card"
              : upd.category === "answer-keys"
                ? "Answer Key"
                : upd.category === "results"
                  ? "Result"
                  : "Notification",
        title: upd.title,
        titleGu: upd.titleGu ?? upd.title,
        pdfPageRef: null,
      }),
    ),
  };
}

export interface PaginatedRecruitmentsResult {
  items: FrontendRecruitment[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  requiresAuthForFilter?: "saved" | "eligibility" | null;
  truncatedEvaluation?: boolean;
}

const MAX_SERVER_EVALUATION_ROWS = 500;

export async function listFrontendRecruitmentsPaginated(options?: {
  candidateInput?: CandidateEligibilityInput | null;
  userId?: string | null;
  filters?: Partial<JobFilterState>;
  authorityCode?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedRecruitmentsResult> {
  const activeFilters: JobFilterState = {
    ...DEFAULT_JOB_FILTERS,
    ...options?.filters,
    ...(options?.authorityCode ? { authority: options.authorityCode } : {}),
    ...(options?.search !== undefined ? { q: options.search } : {}),
    ...(options?.page !== undefined ? { page: options.page } : {}),
  };
  const page = Math.max(1, activeFilters.page);
  const pageSize = Math.min(100, Math.max(1, options?.pageSize ?? JOBS_PAGE_SIZE));

  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, page: 1, pageSize, totalPages: 1 };
  }

  if (activeFilters.savedOnly && !options?.userId) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      requiresAuthForFilter: "saved",
    };
  }

  if (
    (activeFilters.tab === "eligible" ||
      activeFilters.eligibility === "eligible" ||
      activeFilters.eligibility === "not_eligible") &&
    !options?.candidateInput
  ) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      requiresAuthForFilter: "eligibility",
    };
  }

  let savedIds: string[] = [];
  if (activeFilters.savedOnly && options?.userId) {
    const savedRows = await prisma.savedResource.findMany({
      where: { userId: options.userId, resourceType: "job" },
      select: { resourceId: true },
    });
    savedIds = savedRows.map((r) => r.resourceId);
    if (savedIds.length === 0) {
      return { items: [], total: 0, page: 1, pageSize, totalPages: 1 };
    }
  }

  const authorityCondition: Prisma.RecruitmentWhereInput =
    activeFilters.authority !== "all"
      ? activeFilters.authority === "GPSC"
        ? { authority: { code: { in: ["GPSC", "GPSC_OJAS"] } } }
        : { authority: { code: activeFilters.authority } }
      : {};

  const searchCondition: Prisma.RecruitmentWhereInput = activeFilters.q
    ? {
        OR: [
          { title: { contains: activeFilters.q, mode: "insensitive" } },
          { titleGu: { contains: activeFilters.q, mode: "insensitive" } },
          { adNumber: { contains: activeFilters.q, mode: "insensitive" } },
          { department: { contains: activeFilters.q, mode: "insensitive" } },
          { departmentGu: { contains: activeFilters.q, mode: "insensitive" } },
          { authority: { name: { contains: activeFilters.q, mode: "insensitive" } } },
          { authority: { code: { contains: activeFilters.q, mode: "insensitive" } } },
          {
            eligibilityRule: {
              is: {
                educationSummary: { contains: activeFilters.q, mode: "insensitive" },
              },
            },
          },
        ],
      }
    : {};

  const where: Prisma.RecruitmentWhereInput = {
    verificationState: { in: ["VERIFIED", "NEEDS_REVIEW", "PENDING"] },
    NOT: NON_RECRUITMENT_TITLE_TERMS.map((term) => ({
      title: { contains: term, mode: "insensitive" as const },
    })),
    ...authorityCondition,
    ...searchCondition,
    ...(activeFilters.jobClass !== "all"
      ? { jobClass: Number(activeFilters.jobClass) }
      : {}),
    ...(activeFilters.employmentType !== "all"
      ? { employmentType: activeFilters.employmentType }
      : {}),
    ...(activeFilters.department !== "all"
      ? { department: { contains: activeFilters.department, mode: "insensitive" } }
      : {}),
    ...(activeFilters.savedOnly ? { id: { in: savedIds } } : {}),
  };

  const [rows, totalDbMatches] = await Promise.all([
    prisma.recruitment.findMany({
      where,
      include: {
        authority: true,
        vacancy: true,
        salary: true,
        applicationFee: true,
        eligibilityRule: true,
        importantDates: true,
        documents: true,
        updates: { orderBy: { publishedAt: "desc" }, take: 5 },
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: MAX_SERVER_EVALUATION_ROWS,
    }),
    prisma.recruitment.count({ where }),
  ]);

  const mapped = rows
    .filter(
      (row) =>
        !isNonRecruitmentNoticeTitle(row.title) &&
        !isEmergencyUnpublished(row.fieldEvidenceJson) &&
        !isSourceRestrictedFromPublicApi(row.authority?.code ?? "")
    )
    .map((row) => mapDbRecruitmentToFrontend(row, options?.candidateInput));

  const filteredAndSorted = filterAndSortJobs(
    mapped,
    { ...activeFilters, q: "" },
    savedIds,
  );

  const total = filteredAndSorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const effectivePage = Math.min(page, totalPages);
  const startIndex = (effectivePage - 1) * pageSize;

  return {
    items: filteredAndSorted.slice(startIndex, startIndex + pageSize),
    total,
    page: effectivePage,
    pageSize,
    totalPages,
    truncatedEvaluation: totalDbMatches > MAX_SERVER_EVALUATION_ROWS,
  };
}

export async function listFrontendRecruitments(
  candidateInput?: CandidateEligibilityInput | null,
): Promise<FrontendRecruitment[]> {
  const res = await listFrontendRecruitmentsPaginated({
    candidateInput,
    page: 1,
    pageSize: 100,
  });
  return res.items;
}

export async function getFrontendRecruitmentBySlug(
  slug: string,
  candidateInput?: CandidateEligibilityInput | null,
): Promise<FrontendRecruitment | null> {
  if (!isDatabaseConfigured()) return null;
  const row = await prisma.recruitment.findUnique({
    where: { slug },
    include: {
      authority: true,
      vacancy: true,
      salary: true,
      applicationFee: true,
      eligibilityRule: true,
      importantDates: true,
      documents: true,
      updates: { orderBy: { publishedAt: "desc" } },
      exams: { include: { stages: true, syllabi: true } },
    },
  });
  if (
    !row ||
    isNonRecruitmentNoticeTitle(row.title) ||
    isEmergencyUnpublished(row.fieldEvidenceJson) ||
    isSourceRestrictedFromPublicApi(row.authority?.code ?? "")
  ) {
    return null;
  }
  return mapDbRecruitmentToFrontend(row, candidateInput);
}

function toUpdateCategorySlug(cat: string): UpdateCategorySlug {
  const valid: UpdateCategorySlug[] = [
    "new-recruitment",
    "admit-cards",
    "results",
    "answer-keys",
    "corrigendum",
    "exam-schedule",
    "document-verification",
  ];
  return valid.includes(cat as UpdateCategorySlug)
    ? (cat as UpdateCategorySlug)
    : "new-recruitment";
}

const UPDATE_TYPE_LABELS: Record<UpdateCategorySlug, { en: string; gu: string }> = {
  "new-recruitment": { en: "New Recruitment", gu: "નવી ભરતી" },
  "admit-cards": { en: "Admit Card", gu: "કોલ લેટર" },
  results: { en: "Result", gu: "પરિણામ" },
  "answer-keys": { en: "Answer Key", gu: "આન્સર કી" },
  corrigendum: { en: "Corrigendum", gu: "સુધારો" },
  "exam-schedule": { en: "Exam Schedule", gu: "પરીક્ષા કાર્યક્રમ" },
  "document-verification": { en: "Doc Verification", gu: "ડોક્યુમેન્ટ ચકાસણી" },
};

type UpdateWithRelations = Prisma.RecruitmentUpdateGetPayload<{
  include: {
    authority: true;
    recruitment: { select: { slug: true; adNumber: true; title: true } };
  };
}>;

function mapDbUpdateToFrontend(row: UpdateWithRelations): FrontendUpdate {
  const category = toUpdateCategorySlug(row.category);
  const labels = UPDATE_TYPE_LABELS[category];
  const authorityShort = toAuthorityShort(row.authority?.code ?? "GSSSB");
  return {
    id: row.id,
    slug: row.slug,
    category,
    typeLabel: labels.en,
    typeLabelGu: labels.gu,
    title: row.title,
    titleGu: row.titleGu ?? row.title,
    shortDescription: row.shortDescription,
    shortDescriptionGu: row.shortDescription,
    fullDetails: row.fullDetails ?? row.shortDescription,
    fullDetailsGu: row.fullDetails ?? row.shortDescription,
    authorityShort,
    authorityFull: row.authority?.name ?? authorityShort,
    adNumber: row.recruitment?.adNumber ?? "N/A",
    recruitmentId: row.recruitmentId ?? "",
    recruitmentSlug: row.recruitment?.slug ?? "",
    recruitmentTitle: row.recruitment?.title ?? row.title,
    publishedIso: new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(row.publishedAt),
    publishedLabel: formatDateLabel(row.publishedAt),
    officialPdfUrl: row.officialPdfUrl,
    sourceUrl: row.sourceUrl,
    pdfPageRef: null,
    verificationStatus: toVerificationStatus(row.verificationState),
    corrigendumChanges: Array.isArray(row.corrigendumDiffJson)
      ? (row.corrigendumDiffJson as unknown as CorrigendumDiff[])
      : undefined,
  };
}

export interface PaginatedUpdatesResult {
  items: FrontendUpdate[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  requiresAuthForFilter?: "tracked" | null;
}

export async function listFrontendUpdatesPaginated(options?: {
  category?: string;
  filters?: Partial<UpdateFilterState>;
  userId?: string | null;
  pageSize?: number;
}): Promise<PaginatedUpdatesResult> {
  const activeFilters: UpdateFilterState = {
    ...DEFAULT_UPDATE_FILTERS,
    ...options?.filters,
  };
  const page = Math.max(1, activeFilters.page);
  const pageSize = Math.min(100, Math.max(1, options?.pageSize ?? UPDATES_PAGE_SIZE));

  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, page: 1, pageSize, totalPages: 1 };
  }

  if (activeFilters.trackedOnly && !options?.userId) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      requiresAuthForFilter: "tracked",
    };
  }

  let trackedRecruitmentIds: string[] = [];
  if (activeFilters.trackedOnly && options?.userId) {
    const trackedRows = await prisma.trackedExam.findMany({
      where: { userId: options.userId },
      select: { recruitmentId: true },
    });
    trackedRecruitmentIds = trackedRows.map((r) => r.recruitmentId);
    if (trackedRecruitmentIds.length === 0) {
      return { items: [], total: 0, page: 1, pageSize, totalPages: 1 };
    }
  }

  const authorityCondition: Prisma.RecruitmentUpdateWhereInput =
    activeFilters.authority !== "all"
      ? activeFilters.authority === "GPSC"
        ? { authority: { code: { in: ["GPSC", "GPSC_OJAS"] } } }
        : { authority: { code: activeFilters.authority } }
      : {};

  const searchCondition: Prisma.RecruitmentUpdateWhereInput = activeFilters.q
    ? {
        OR: [
          { title: { contains: activeFilters.q, mode: "insensitive" } },
          { titleGu: { contains: activeFilters.q, mode: "insensitive" } },
          { shortDescription: { contains: activeFilters.q, mode: "insensitive" } },
          { authority: { name: { contains: activeFilters.q, mode: "insensitive" } } },
          { authority: { code: { contains: activeFilters.q, mode: "insensitive" } } },
          {
            recruitment: {
              is: {
                OR: [
                  { adNumber: { contains: activeFilters.q, mode: "insensitive" } },
                  { title: { contains: activeFilters.q, mode: "insensitive" } },
                ],
              },
            },
          },
        ],
      }
    : {};

  const where: Prisma.RecruitmentUpdateWhereInput = {
    ...(options?.category && options.category !== "all"
      ? { category: options.category }
      : {}),
    ...authorityCondition,
    ...searchCondition,
    ...(activeFilters.trackedOnly
      ? { recruitmentId: { in: trackedRecruitmentIds } }
      : {}),
  };

  const orderBy: Prisma.RecruitmentUpdateOrderByWithRelationInput[] =
    activeFilters.sort === "oldest"
      ? [{ publishedAt: "asc" }, { id: "asc" }]
      : [{ publishedAt: "desc" }, { id: "asc" }];

  const total = await prisma.recruitmentUpdate.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const effectivePage = Math.min(page, totalPages);

  const rows = await prisma.recruitmentUpdate.findMany({
    where,
    include: {
      authority: true,
      recruitment: {
        select: { slug: true, adNumber: true, title: true, fieldEvidenceJson: true },
      },
    },
    orderBy,
    skip: (effectivePage - 1) * pageSize,
    take: pageSize,
  });

  const visibleItems = rows
    .filter(
      (row) =>
        !isSourceRestrictedFromPublicApi(row.authority?.code ?? "") &&
        !isEmergencyUnpublished(row.recruitment?.fieldEvidenceJson)
    )
    .map(mapDbUpdateToFrontend);

  return {
    items: visibleItems,
    total: visibleItems.length === rows.length ? total : visibleItems.length,
    page: effectivePage,
    pageSize,
    totalPages,
  };
}

export async function listFrontendUpdates(
  category?: string,
): Promise<FrontendUpdate[]> {
  const res = await listFrontendUpdatesPaginated({
    category,
    pageSize: 100,
  });
  return res.items;
}

export async function getFrontendUpdateBySlug(
  slug: string,
): Promise<FrontendUpdate | null> {
  if (!isDatabaseConfigured()) return null;
  const row = await prisma.recruitmentUpdate.findUnique({
    where: { slug },
    include: {
      authority: true,
      recruitment: {
        select: { slug: true, adNumber: true, title: true, fieldEvidenceJson: true },
      },
    },
  });
  if (
    !row ||
    isSourceRestrictedFromPublicApi(row.authority?.code ?? "") ||
    isEmergencyUnpublished(row.recruitment?.fieldEvidenceJson)
  ) {
    return null;
  }
  return mapDbUpdateToFrontend(row);
}

export interface PaginatedCalendarResult {
  events: FrontendCalendarEvent[];
  total: number;
  requiresAuthForFilter?: "tracked" | null;
}

export async function listFrontendCalendarEventsFiltered(options?: {
  dateFromIso?: string;
  dateToIso?: string;
  authority?: string;
  eventType?: string;
  trackedOnly?: boolean;
  userId?: string | null;
}): Promise<PaginatedCalendarResult> {
  if (!isDatabaseConfigured()) {
    return { events: [], total: 0 };
  }

  if (options?.trackedOnly && !options?.userId) {
    return { events: [], total: 0, requiresAuthForFilter: "tracked" };
  }

  let trackedRecruitmentIds: string[] = [];
  if (options?.trackedOnly && options?.userId) {
    const tracked = await prisma.trackedExam.findMany({
      where: { userId: options.userId },
      select: { recruitmentId: true },
    });
    trackedRecruitmentIds = tracked.map((t) => t.recruitmentId);
    if (trackedRecruitmentIds.length === 0) {
      return { events: [], total: 0 };
    }
  }

  const authorityCondition: Prisma.CalendarEventWhereInput =
    options?.authority && options.authority !== "all"
      ? options.authority === "GPSC"
        ? {
            OR: [
              { recruitment: { is: { authority: { code: { in: ["GPSC", "GPSC_OJAS"] } } } } },
              { exam: { is: { authority: { code: { in: ["GPSC", "GPSC_OJAS"] } } } } },
            ],
          }
        : {
            OR: [
              { recruitment: { is: { authority: { code: options.authority } } } },
              { exam: { is: { authority: { code: options.authority } } } },
            ],
          }
      : {};

  const dateFilter: Prisma.StringFilter | undefined =
    options?.dateFromIso || options?.dateToIso
      ? {
          ...(options?.dateFromIso ? { gte: options.dateFromIso } : {}),
          ...(options?.dateToIso ? { lte: options.dateToIso } : {}),
        }
      : undefined;

  const where: Prisma.CalendarEventWhereInput = {
    ...(dateFilter ? { dateIso: dateFilter } : {}),
    ...(options?.eventType && options.eventType !== "all"
      ? { eventType: options.eventType }
      : {}),
    ...(options?.trackedOnly
      ? { recruitmentId: { in: trackedRecruitmentIds } }
      : {}),
    ...authorityCondition,
  };

  const [rows, total] = await Promise.all([
    prisma.calendarEvent.findMany({
      where,
      include: {
        exam: { include: { authority: true } },
        recruitment: { include: { authority: true } },
      },
      orderBy: [{ dateIso: "asc" }, { id: "asc" }],
      take: 500,
    }),
    prisma.calendarEvent.count({ where }),
  ]);

  const validType: CalendarEventType[] = [
    "application_start",
    "application_close",
    "fee_deadline",
    "admit_card",
    "exam",
    "doc_verification",
    "result",
  ];
  const validStatus: CalendarEventStatus[] = [
    "confirmed",
    "tentative",
    "postponed",
    "cancelled",
  ];

  const seenEventKeys = new Set<string>();
  const events: FrontendCalendarEvent[] = [];
  for (const row of rows) {
    const authCode =
      row.recruitment?.authority?.code ?? row.exam?.authority?.code ?? "OTHER";
    if (
      isSourceRestrictedFromPublicApi(authCode) ||
      isEmergencyUnpublished(row.recruitment?.fieldEvidenceJson)
    ) {
      continue;
    }
    const eventType = validType.includes(row.eventType as CalendarEventType)
      ? (row.eventType as CalendarEventType)
      : "exam";
    const dedupKey = `${row.recruitmentId ?? row.examId ?? row.id}::${eventType}::${row.dateIso}`;
    if (seenEventKeys.has(dedupKey)) continue;
    seenEventKeys.add(dedupKey);

    events.push({
      id: row.id,
      recruitmentId: row.recruitmentId ?? "",
      recruitmentSlug: row.recruitment?.slug ?? "",
      title: row.title,
      titleGu: row.titleGu ?? row.title,
      authorityShort: toAuthorityShort(authCode),
      adNumber: row.recruitment?.adNumber ?? "N/A",
      dateIso: row.dateIso,
      startTimeIst: row.startTimeIst,
      endTimeIst: row.endTimeIst,
      type: eventType,
      status: validStatus.includes(row.status as CalendarEventStatus)
        ? (row.status as CalendarEventStatus)
        : "confirmed",
      summary: row.title,
      summaryGu: row.titleGu ?? row.title,
      officialUrl: row.officialUrl,
      verificationStatus: toVerificationStatus(row.verificationState),
    });
  }

  return { events, total: events.length === rows.length ? total : events.length };
}

export async function listFrontendCalendarEvents(): Promise<FrontendCalendarEvent[]> {
  const res = await listFrontendCalendarEventsFiltered();
  return res.events;
}

export interface PaginatedExamHubsResult {
  items: FrontendExamHub[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function listFrontendExamHubsPaginated(
  filters?: Partial<DirectoryFilterState>,
  pageSize: number = EXAMS_PAGE_SIZE,
): Promise<PaginatedExamHubsResult> {
  const page = Math.max(1, filters?.page ?? 1);
  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, page: 1, pageSize, totalPages: 1 };
  }
  const q = filters?.q?.trim() ?? "";
  const authority = filters?.authority ?? "all";

  const where: Prisma.ExamWhereInput = {
    ...(authority !== "all"
      ? authority === "GPSC"
        ? { authority: { code: { in: ["GPSC", "GPSC_OJAS"] } } }
        : { authority: { code: authority } }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { titleGu: { contains: q, mode: "insensitive" } },
            { overview: { contains: q, mode: "insensitive" } },
            { authority: { name: { contains: q, mode: "insensitive" } } },
            { authority: { code: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const total = await prisma.exam.count({ where });
  const todayIso = getTodayIstIso();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const effectivePage = Math.min(page, totalPages);

  const rows = await prisma.exam.findMany({
    where,
    include: {
      authority: true,
      recruitment: true,
      stages: true,
      syllabi: { select: { slug: true }, take: 1 },
      calendarEvents: {
        orderBy: { dateIso: "asc" },
      },
      historicalCutoffs: { orderBy: { year: "desc" } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    skip: (effectivePage - 1) * pageSize,
    take: pageSize,
  });

  const visibleRows = rows.filter(
    (row) =>
      !isSourceRestrictedFromPublicApi(row.authority.code) &&
      !isEmergencyUnpublished(row.recruitment?.fieldEvidenceJson)
  );

  const items: FrontendExamHub[] = visibleRows.map((row) => {
    const nextEvent = row.calendarEvents.find((e) => e.dateIso >= todayIso);
    const pastEvent = !nextEvent
      ? row.calendarEvents[row.calendarEvents.length - 1]
      : undefined;
    const displayEvent = nextEvent ?? pastEvent;
    const nextExamStatus: FrontendExamHub["nextExamStatus"] = nextEvent
      ? nextEvent.status === "tentative"
        ? "tentative"
        : "confirmed"
      : pastEvent
        ? "completed"
        : "unannounced";
    return {
      id: row.id,
      slug: row.slug,
      recruitmentId: row.recruitmentId ?? "",
      recruitmentSlug: row.recruitment?.slug ?? "",
      syllabusSlug: row.syllabi[0]?.slug ?? "",
      title: row.title,
      titleGu: row.titleGu ?? row.title,
      authorityShort: toAuthorityShort(row.authority.code),
      authorityFull: row.authority.name,
      overview: row.overview ?? `${row.title} (${row.authority.name}).`,
      overviewGu: row.titleGu ?? row.title,
      nextExamDateLabel: displayEvent ? formatDateLabel(displayEvent.dateIso) : null,
      daysRemaining: nextEvent ? computeDaysRemaining(nextEvent.dateIso) : null,
      nextExamStatus,
      officialUrl: nextEvent?.officialUrl ?? row.recruitment?.sourceUrl ?? null,
      stages: row.stages.map((s) => ({
        name: s.name,
        totalMarks: s.totalMarks,
        duration: s.duration,
        negativeMarking: s.negativeMarking,
      })),
      historicalCutoffs: row.historicalCutoffs.map((c) => ({
        year: c.year,
        stage: c.stage,
        generalMarks: c.generalMarks,
        ewsMarks: c.ewsMarks,
        sebcMarks: c.sebcMarks,
        scMarks: c.scMarks,
        stMarks: c.stMarks,
        totalMarks: c.totalMarks,
        verified: c.verified,
        sourceNote: c.sourceNote ?? "Official record",
      })),
    };
  });

  return {
    items,
    total: visibleRows.length === rows.length ? total : visibleRows.length,
    page: effectivePage,
    pageSize,
    totalPages,
  };
}

export async function listFrontendExamHubs(): Promise<FrontendExamHub[]> {
  const res = await listFrontendExamHubsPaginated({}, 50);
  return res.items;
}

export async function getFrontendExamHubBySlug(
  slug: string,
): Promise<FrontendExamHub | null> {
  if (!isDatabaseConfigured()) return null;
  const row = await prisma.exam.findUnique({
    where: { slug },
    include: {
      authority: true,
      recruitment: true,
      stages: true,
      syllabi: { select: { slug: true }, take: 1 },
      calendarEvents: {
        orderBy: { dateIso: "asc" },
      },
      historicalCutoffs: { orderBy: { year: "desc" } },
    },
  });
  if (
    !row ||
    isSourceRestrictedFromPublicApi(row.authority.code) ||
    isEmergencyUnpublished(row.recruitment?.fieldEvidenceJson)
  ) {
    return null;
  }
  const todayIso = getTodayIstIso();
  const nextEvent = row.calendarEvents.find((e) => e.dateIso >= todayIso);
  const pastEvent = !nextEvent
    ? row.calendarEvents[row.calendarEvents.length - 1]
    : undefined;
  const displayEvent = nextEvent ?? pastEvent;
  const nextExamStatus: FrontendExamHub["nextExamStatus"] = nextEvent
    ? nextEvent.status === "tentative"
      ? "tentative"
      : "confirmed"
    : pastEvent
      ? "completed"
      : "unannounced";
  return {
    id: row.id,
    slug: row.slug,
    recruitmentId: row.recruitmentId ?? "",
    recruitmentSlug: row.recruitment?.slug ?? "",
    syllabusSlug: row.syllabi[0]?.slug ?? "",
    title: row.title,
    titleGu: row.titleGu ?? row.title,
    authorityShort: toAuthorityShort(row.authority.code),
    authorityFull: row.authority.name,
    overview: row.overview ?? `${row.title} (${row.authority.name}).`,
    overviewGu: row.titleGu ?? row.title,
    nextExamDateLabel: displayEvent ? formatDateLabel(displayEvent.dateIso) : null,
    daysRemaining: nextEvent ? computeDaysRemaining(nextEvent.dateIso) : null,
    nextExamStatus,
    officialUrl: nextEvent?.officialUrl ?? row.recruitment?.sourceUrl ?? null,
    stages: row.stages.map((s) => ({
      name: s.name,
      totalMarks: s.totalMarks,
      duration: s.duration,
      negativeMarking: s.negativeMarking,
    })),
    historicalCutoffs: row.historicalCutoffs.map((c) => ({
      year: c.year,
      stage: c.stage,
      generalMarks: c.generalMarks,
      ewsMarks: c.ewsMarks,
      sebcMarks: c.sebcMarks,
      scMarks: c.scMarks,
      stMarks: c.stMarks,
      totalMarks: c.totalMarks,
      verified: c.verified,
      sourceNote: c.sourceNote ?? "Official record",
    })),
  };
}

function mapDbSyllabusToFrontend(
  row: Prisma.SyllabusGetPayload<{
    include: {
      exam: {
        include: {
          authority: true;
          recruitment: { select: { id: true; adNumber: true } };
          stages: true;
        };
      };
      subjects: { include: { topics: true } };
    };
  }>,
): FrontendSyllabus {
  return {
    id: row.id,
    slug: row.slug,
    recruitmentId: row.exam.recruitmentId ?? "",
    examTitle: row.title,
    examTitleGu: row.exam.titleGu ?? row.title,
    authorityShort: toAuthorityShort(row.exam.authority.code),
    adNumber: row.exam.recruitment?.adNumber ?? "N/A",
    officialPdfUrl: row.officialPdfUrl,
    lastUpdatedLabel: formatDateLabel(row.lastUpdatedAt),
    verificationStatus: toVerificationStatus(row.verificationState),
    stages: [
      {
        id: row.exam.stages[0]?.id ?? `${row.id}-stage`,
        stageName: row.exam.stages[0]?.name ?? "Written Examination",
        stageNameGu: row.exam.stages[0]?.name ?? "લેખિત પરીક્ષા",
        totalMarks: row.exam.stages[0]?.totalMarks ?? null,
        duration: row.exam.stages[0]?.duration ?? null,
        negativeMarking: row.exam.stages[0]?.negativeMarking ?? null,
        subjects: row.subjects.map((sub) => ({
          id: sub.id,
          name: sub.name,
          nameGu: sub.name,
          marksWeight: sub.marksWeight,
          topics: sub.topics.map((t) => ({
            id: t.id,
            title: t.title,
            titleGu: t.titleGu ?? t.title,
          })),
        })),
      },
    ],
  };
}

export interface PaginatedSyllabiResult {
  items: FrontendSyllabus[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function listFrontendSyllabiPaginated(
  filters?: Partial<DirectoryFilterState>,
  pageSize: number = SYLLABUS_PAGE_SIZE,
): Promise<PaginatedSyllabiResult> {
  const page = Math.max(1, filters?.page ?? 1);
  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, page: 1, pageSize, totalPages: 1 };
  }
  const q = filters?.q?.trim() ?? "";
  const authority = filters?.authority ?? "all";

  const where: Prisma.SyllabusWhereInput = {
    ...(authority !== "all"
      ? authority === "GPSC"
        ? { exam: { is: { authority: { code: { in: ["GPSC", "GPSC_OJAS"] } } } } }
        : { exam: { is: { authority: { code: authority } } } }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { exam: { is: { title: { contains: q, mode: "insensitive" } } } },
            { exam: { is: { titleGu: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const total = await prisma.syllabus.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const effectivePage = Math.min(page, totalPages);

  const rows = await prisma.syllabus.findMany({
    where,
    include: {
      exam: {
        include: {
          authority: true,
          recruitment: { select: { id: true, adNumber: true, fieldEvidenceJson: true } },
          stages: true,
        },
      },
      subjects: {
        include: { topics: true },
      },
    },
    orderBy: [{ lastUpdatedAt: "desc" }, { id: "asc" }],
    skip: (effectivePage - 1) * pageSize,
    take: pageSize,
  });

  const visibleRows = rows.filter(
    (row) =>
      !isSourceRestrictedFromPublicApi(row.exam.authority.code) &&
      !isEmergencyUnpublished(row.exam.recruitment?.fieldEvidenceJson)
  );

  return {
    items: visibleRows.map(mapDbSyllabusToFrontend),
    total: visibleRows.length === rows.length ? total : visibleRows.length,
    page: effectivePage,
    pageSize,
    totalPages,
  };
}

export async function listFrontendSyllabi(): Promise<FrontendSyllabus[]> {
  const res = await listFrontendSyllabiPaginated({}, 50);
  return res.items;
}

export async function getFrontendSyllabusBySlug(
  slug: string,
): Promise<FrontendSyllabus | null> {
  if (!isDatabaseConfigured()) return null;
  const row = await prisma.syllabus.findUnique({
    where: { slug },
    include: {
      exam: {
        include: {
          authority: true,
          recruitment: { select: { id: true, adNumber: true, fieldEvidenceJson: true } },
          stages: true,
        },
      },
      subjects: {
        include: { topics: true },
      },
    },
  });
  if (
    !row ||
    isSourceRestrictedFromPublicApi(row.exam.authority.code) ||
    isEmergencyUnpublished(row.exam.recruitment?.fieldEvidenceJson)
  ) {
    return null;
  }
  return mapDbSyllabusToFrontend(row);
}

export interface PaginatedPapersResult {
  items: FrontendQuestionPaper[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  availableYears: number[];
}

export async function listFrontendQuestionPapersPaginated(
  filters?: Partial<PapersFilterState>,
  pageSize: number = PAPERS_PAGE_SIZE,
): Promise<PaginatedPapersResult> {
  const page = Math.max(1, filters?.page ?? 1);
  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, page: 1, pageSize, totalPages: 1, availableYears: [] };
  }
  const q = filters?.q?.trim() ?? "";
  const authority = filters?.authority ?? "all";
  const yearNum =
    filters?.year && filters.year !== "all" && /^\d{4}$/.test(filters.year)
      ? Number(filters.year)
      : null;

  const where: Prisma.QuestionPaperWhereInput = {
    ...(authority !== "all"
      ? authority === "GPSC"
        ? { exam: { is: { authority: { code: { in: ["GPSC", "GPSC_OJAS"] } } } } }
        : { exam: { is: { authority: { code: authority } } } }
      : {}),
    ...(yearNum !== null ? { year: yearNum } : {}),
    ...(q
      ? {
          OR: [
            { subject: { contains: q, mode: "insensitive" } },
            { stage: { contains: q, mode: "insensitive" } },
            { exam: { is: { title: { contains: q, mode: "insensitive" } } } },
            { exam: { is: { titleGu: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const [total, yearGroups] = await Promise.all([
    prisma.questionPaper.count({ where }),
    prisma.questionPaper.findMany({
      distinct: ["year"],
      select: { year: true },
      orderBy: { year: "desc" },
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const effectivePage = Math.min(page, totalPages);

  const rows = await prisma.questionPaper.findMany({
    where,
    include: {
      exam: {
        include: {
          authority: true,
          recruitment: { select: { fieldEvidenceJson: true } },
        },
      },
    },
    orderBy: [{ year: "desc" }, { id: "asc" }],
    skip: (effectivePage - 1) * pageSize,
    take: pageSize,
  });

  const visibleRows = rows.filter(
    (row) =>
      !isSourceRestrictedFromPublicApi(row.exam.authority.code) &&
      !isEmergencyUnpublished(row.exam.recruitment?.fieldEvidenceJson)
  );

  const visibleYears = Array.from(
    new Set(visibleRows.map((row) => row.year))
  ).sort((a, b) => b - a);
  void yearGroups;

  return {
    items: visibleRows.map((row) => ({
      id: row.id,
      recruitmentId: row.exam.recruitmentId ?? "",
      examName: row.exam.title,
      examNameGu: row.exam.titleGu ?? row.exam.title,
      authorityShort: toAuthorityShort(row.exam.authority.code),
      year: row.year,
      subject: row.subject,
      stage: row.stage,
      officialPaperUrl: row.officialPaperUrl,
      answerKeyUrl: row.answerKeyUrl,
      answerKeyStatus: row.answerKeyUrl ? "Available" : "Not published",
      verificationStatus: toVerificationStatus(row.verificationState),
    })),
    total: visibleRows.length === rows.length ? total : visibleRows.length,
    page: effectivePage,
    pageSize,
    totalPages,
    availableYears: visibleYears,
  };
}

export async function listFrontendQuestionPapers(): Promise<FrontendQuestionPaper[]> {
  const res = await listFrontendQuestionPapersPaginated({}, 100);
  return res.items;
}

export async function listUserApplicationResources(userId: string): Promise<{
  jobs: FrontendRecruitment[];
  examHubs: FrontendExamHub[];
}> {
  if (!isDatabaseConfigured() || !userId) {
    return { jobs: [], examHubs: [] };
  }

  const apps = await prisma.userApplication.findMany({
    where: { userId },
    select: { recruitmentId: true },
  });
  const recruitmentIds = Array.from(new Set(apps.map((a) => a.recruitmentId)));
  if (recruitmentIds.length === 0) {
    return { jobs: [], examHubs: [] };
  }

  const todayIso = getTodayIstIso();
  const [recruitmentRows, examRows] = await Promise.all([
    prisma.recruitment.findMany({
      where: { id: { in: recruitmentIds } },
      include: {
        authority: true,
        vacancy: true,
        salary: true,
        applicationFee: true,
        eligibilityRule: true,
        importantDates: true,
        documents: true,
        updates: true,
      },
    }),
    prisma.exam.findMany({
      where: { recruitmentId: { in: recruitmentIds } },
      include: {
        authority: true,
        recruitment: true,
        syllabi: { select: { slug: true }, take: 1 },
        calendarEvents: {
          where: { dateIso: { gte: todayIso } },
          orderBy: { dateIso: "asc" },
          take: 1,
        },
        historicalCutoffs: { orderBy: { year: "desc" } },
      },
    }),
  ]);

  const examHubs: FrontendExamHub[] = examRows.map((row) => {
    const nextEvent = row.calendarEvents[0];
    return {
      id: row.id,
      slug: row.slug,
      recruitmentId: row.recruitmentId ?? "",
      recruitmentSlug: row.recruitment?.slug ?? "",
      syllabusSlug: row.syllabi[0]?.slug ?? "",
      title: row.title,
      titleGu: row.titleGu ?? row.title,
      authorityShort: toAuthorityShort(row.authority.code),
      authorityFull: row.authority.name,
      overview: row.overview ?? `${row.title} (${row.authority.name}).`,
      overviewGu: row.titleGu ?? row.title,
      nextExamDateLabel: nextEvent ? formatDateLabel(nextEvent.dateIso) : null,
      daysRemaining: nextEvent ? computeDaysRemaining(nextEvent.dateIso) : null,
      historicalCutoffs: row.historicalCutoffs.map((c) => ({
        year: c.year,
        stage: c.stage,
        generalMarks: c.generalMarks,
        ewsMarks: c.ewsMarks,
        sebcMarks: c.sebcMarks,
        scMarks: c.scMarks,
        stMarks: c.stMarks,
        totalMarks: c.totalMarks,
        verified: c.verified,
        sourceNote: c.sourceNote ?? "Official record",
      })),
    };
  });

  return {
    jobs: recruitmentRows.map((row) => mapDbRecruitmentToFrontend(row, null)),
    examHubs,
  };
}

export async function listUserSavedResources(userId: string): Promise<{
  jobs: FrontendRecruitment[];
  examHubs: FrontendExamHub[];
  updates: FrontendUpdate[];
  syllabi: FrontendSyllabus[];
  papers: FrontendQuestionPaper[];
}> {
  if (!isDatabaseConfigured() || !userId) {
    return { jobs: [], examHubs: [], updates: [], syllabi: [], papers: [] };
  }

  const [savedRows, trackedRows] = await Promise.all([
    prisma.savedResource.findMany({
      where: { userId },
      select: { resourceType: true, resourceId: true },
    }),
    prisma.trackedExam.findMany({
      where: { userId },
      select: { recruitmentId: true },
    }),
  ]);

  const jobIds = Array.from(
    new Set(
      savedRows
        .filter((r) => r.resourceType === "job")
        .map((r) => r.resourceId),
    ),
  );
  const updateIds = Array.from(
    new Set(
      savedRows
        .filter((r) => r.resourceType === "update")
        .map((r) => r.resourceId),
    ),
  );
  const resourceIds = Array.from(
    new Set(
      savedRows
        .filter(
          (r) =>
            r.resourceType === "syllabus" || r.resourceType === "paper",
        )
        .map((r) => r.resourceId),
    ),
  );
  const trackedRecruitmentIds = Array.from(
    new Set(trackedRows.map((r) => r.recruitmentId)),
  );

  const todayIso = getTodayIstIso();

  const [recruitmentRows, examRows, updateRows, syllabusRows, paperRows] =
    await Promise.all([
      jobIds.length > 0
        ? prisma.recruitment.findMany({
            where: { id: { in: jobIds } },
            include: {
              authority: true,
              vacancy: true,
              salary: true,
              applicationFee: true,
              eligibilityRule: true,
              importantDates: true,
              documents: true,
              updates: true,
            },
          })
        : Promise.resolve([]),
      trackedRecruitmentIds.length > 0
        ? prisma.exam.findMany({
            where: { recruitmentId: { in: trackedRecruitmentIds } },
            include: {
              authority: true,
              recruitment: true,
              syllabi: { select: { slug: true }, take: 1 },
              calendarEvents: {
                where: { dateIso: { gte: todayIso } },
                orderBy: { dateIso: "asc" },
                take: 1,
              },
              historicalCutoffs: { orderBy: { year: "desc" } },
            },
          })
        : Promise.resolve([]),
      updateIds.length > 0
        ? prisma.recruitmentUpdate.findMany({
            where: { id: { in: updateIds } },
            include: {
              authority: true,
              recruitment: {
                select: { slug: true, adNumber: true, title: true },
              },
            },
          })
        : Promise.resolve([]),
      resourceIds.length > 0
        ? prisma.syllabus.findMany({
            where: { id: { in: resourceIds } },
            include: {
              exam: {
                include: {
                  authority: true,
                  recruitment: { select: { id: true, adNumber: true } },
                  stages: true,
                },
              },
              subjects: { include: { topics: true } },
            },
          })
        : Promise.resolve([]),
      resourceIds.length > 0
        ? prisma.questionPaper.findMany({
            where: { id: { in: resourceIds } },
            include: {
              exam: {
                include: { authority: true },
              },
            },
          })
        : Promise.resolve([]),
    ]);

  const examHubs: FrontendExamHub[] = examRows.map((row) => {
    const nextEvent = row.calendarEvents[0];
    return {
      id: row.id,
      slug: row.slug,
      recruitmentId: row.recruitmentId ?? "",
      recruitmentSlug: row.recruitment?.slug ?? "",
      syllabusSlug: row.syllabi[0]?.slug ?? "",
      title: row.title,
      titleGu: row.titleGu ?? row.title,
      authorityShort: toAuthorityShort(row.authority.code),
      authorityFull: row.authority.name,
      overview: row.overview ?? `${row.title} (${row.authority.name}).`,
      overviewGu: row.titleGu ?? row.title,
      nextExamDateLabel: nextEvent ? formatDateLabel(nextEvent.dateIso) : null,
      daysRemaining: nextEvent ? computeDaysRemaining(nextEvent.dateIso) : null,
      historicalCutoffs: row.historicalCutoffs.map((c) => ({
        year: c.year,
        stage: c.stage,
        generalMarks: c.generalMarks,
        ewsMarks: c.ewsMarks,
        sebcMarks: c.sebcMarks,
        scMarks: c.scMarks,
        stMarks: c.stMarks,
        totalMarks: c.totalMarks,
        verified: c.verified,
        sourceNote: c.sourceNote ?? "Official record",
      })),
    };
  });

  return {
    jobs: recruitmentRows.map((row) => mapDbRecruitmentToFrontend(row, null)),
    examHubs,
    updates: updateRows.map(mapDbUpdateToFrontend),
    syllabi: syllabusRows.map(mapDbSyllabusToFrontend),
    papers: paperRows.map((row) => ({
      id: row.id,
      recruitmentId: row.exam.recruitmentId ?? "",
      examName: row.exam.title,
      examNameGu: row.exam.titleGu ?? row.exam.title,
      authorityShort: toAuthorityShort(row.exam.authority.code),
      year: row.year,
      subject: row.subject,
      stage: row.stage,
      officialPaperUrl: row.officialPaperUrl,
      answerKeyUrl: row.answerKeyUrl,
      answerKeyStatus: row.answerKeyUrl ? "Available" : "Not published",
      verificationStatus: toVerificationStatus(row.verificationState),
    })),
  };
}
