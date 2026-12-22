import "server-only";

import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import {
  GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY,
} from "@/server/compliance/source-registry";
import type { SourceCode } from "@/server/sources/types";
import type {
  AdminDashboardCounts,
  AdminDashboardSnapshot,
  AdminFailedExtractionRow,
  AdminNotificationSummary,
  AdminRecruitmentRow,
  AdminScrapeRunRow,
  AdminSourceRow,
  AdminVerificationIssueRow,
  CompliancePermission,
  FieldCompletenessMetric,
} from "@/features/admin/types";

export type {
  AdminDashboardCounts,
  AdminDashboardSnapshot,
  AdminFailedExtractionRow,
  AdminNotificationSummary,
  AdminRecruitmentRow,
  AdminScrapeRunRow,
  AdminSourceRow,
  AdminVerificationIssueRow,
  CompliancePermission,
  FieldCompletenessMetric,
};

const SOURCE_ORDER: SourceCode[] = [
  "OJAS",
  "GPSC",
  "GPSC_OJAS",
  "GSSSB",
  "GPSSB",
  "GPRB",
  "GHC",
  "SEB",
  "GSRTC",
  "MUNICIPAL",
];

function toPercentage(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 100);
}

/**
 * Strips raw PII (emails, user IDs) from fieldEvidenceJson before sending to the admin client.
 */
function sanitizeFieldEvidence(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (key === "_adminReview" && value && typeof value === "object" && !Array.isArray(value)) {
      const review = value as Record<string, unknown>;
      sanitized._adminReview = {
        reviewedAt: typeof review.reviewedAt === "string" ? review.reviewedAt : null,
        note: typeof review.note === "string" ? review.note : null,
        reviewedBy: "admin",
      };
      continue;
    }

    if (key === "_unpublish" && value && typeof value === "object" && !Array.isArray(value)) {
      const unpub = value as Record<string, unknown>;
      sanitized._unpublish = {
        unpublished: Boolean(unpub.unpublished),
        reason: typeof unpub.reason === "string" ? unpub.reason : null,
        updatedAt: typeof unpub.updatedAt === "string" ? unpub.updatedAt : null,
      };
      continue;
    }

    sanitized[key] = value;
  }

  return sanitized;
}

function buildSourcesList(
  dbSources: Array<{
    code: string;
    name: string;
    priority: number;
    baseUrl: string;
    enabled: boolean;
    lastSuccessAt: Date | null;
    lastStatus: string;
    consecutiveFailures: number;
  }>
): AdminSourceRow[] {
  const byCode = new Map(dbSources.map((row) => [row.code.toUpperCase(), row]));

  return SOURCE_ORDER.map((code) => {
    const compliance = GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY[code];
    const dbRow = byCode.get(code);

    return {
      code,
      name: dbRow?.name ?? compliance.sourceName,
      officialDomain: compliance.officialDomain,
      policyUrl: compliance.policyUrl,
      baseUrl: dbRow?.baseUrl ?? `https://${compliance.officialDomain}/`,
      priority: dbRow?.priority ?? 1,
      enabled: dbRow?.enabled ?? false,
      automatedAccessPermission: compliance.automatedAccessPermission,
      reproductionPermission: compliance.reproductionPermission,
      pdfProcessingPermission: compliance.pdfProcessingPermission,
      hyperlinkingPermission: compliance.hyperlinkingPermission,
      lastStatus: dbRow?.lastStatus ?? "idle",
      lastSuccessAt: dbRow?.lastSuccessAt ? dbRow.lastSuccessAt.toISOString() : null,
      consecutiveFailures: dbRow?.consecutiveFailures ?? 0,
      evidenceAndRestrictions: compliance.evidenceAndRestrictions,
    };
  });
}

function buildEmptySnapshot(dbConfigured: boolean): AdminDashboardSnapshot {
  const makeMetric = (
    key: FieldCompletenessMetric["key"],
    labelEn: string,
    labelGu: string,
    count = 0,
    total = 0
  ): FieldCompletenessMetric => ({
    key,
    labelEn,
    labelGu,
    count,
    total,
    percentage: toPercentage(count, total),
  });

  return {
    dbConfigured,
    generatedAt: new Date().toISOString(),
    counts: {
      totalRecruitments: 0,
      activeRecruitments: 0,
      pendingReviewCount: 0,
      failedExtractionCount: 0,
      openIssuesCount: 0,
      duplicateGroupCount: 0,
    },
    fieldCompleteness: {
      vacancies: makeMetric("vacancies", "Vacancies", "ખાલી જગ્યાઓ"),
      education: makeMetric("education", "Education", "શૈક્ષણિક લાયકાત"),
      salary: makeMetric("salary", "Salary / Pay Scale", "પગાર ધોરણ"),
      fees: makeMetric("fees", "Application Fees", "અરજી ફી"),
      appStart: makeMetric("appStart", "Application Start", "અરજી શરૂઆત તારીખ"),
      appClose: makeMetric("appClose", "Application Close", "અરજી છેલ્લી તારીખ"),
      examDate: makeMetric("examDate", "Exam Date", "પરીક્ષા તારીખ"),
    },
    sources: buildSourcesList([]),
    recentRuns: [],
    recruitments: [],
    failedExtractions: [],
    issues: [],
    notificationSummary: {
      pending: 0,
      sent: 0,
      failed: 0,
      suppressed: 0,
      activeSubscriptionCount: 0,
    },
  };
}

export async function getAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  if (!isDatabaseConfigured()) {
    return buildEmptySnapshot(false);
  }

  const [
    totalRecruitments,
    activeRecruitments,
    pendingReviewCount,
    failedExtractionCount,
    openIssuesCount,
    allRecruitmentsForDedup,
    vacanciesCount,
    educationCount,
    salaryCount,
    feesCount,
    appStartCount,
    appCloseCount,
    examDateCount,
    dbSources,
    recentRunsRaw,
    topRecruitmentsRaw,
    failedExtractionsRaw,
    openIssuesRaw,
    recentResolvedIssuesRaw,
    queueStatusGroups,
    activeSubscriptionCount,
  ] = await Promise.all([
    prisma.recruitment.count(),
    prisma.recruitment.count({
      where: {
        status: { in: ["active", "open", "upcoming"] },
      },
    }),
    prisma.recruitment.count({
      where: {
        verificationState: { in: ["PENDING", "NEEDS_REVIEW"] },
      },
    }),
    prisma.extractionJob.count({
      where: { status: "failed" },
    }),
    prisma.verificationIssue.count({
      where: { resolved: false },
    }),
    prisma.recruitment.findMany({
      select: {
        authorityId: true,
        adNumber: true,
        title: true,
      },
    }),
    prisma.recruitment.count({
      where: { vacancy: { isNot: null } },
    }),
    prisma.recruitment.count({
      where: {
        eligibilityRule: {
          is: {
            OR: [
              { educationSummary: { not: null } },
              { requiredLevel: { not: null } },
            ],
          },
        },
      },
    }),
    prisma.recruitment.count({
      where: { salary: { isNot: null } },
    }),
    prisma.recruitment.count({
      where: { applicationFee: { isNot: null } },
    }),
    prisma.recruitment.count({
      where: {
        importantDates: {
          some: {
            kind: "application_start",
            dateIso: { not: null },
          },
        },
      },
    }),
    prisma.recruitment.count({
      where: {
        importantDates: {
          some: {
            kind: "application_close",
            dateIso: { not: null },
          },
        },
      },
    }),
    prisma.recruitment.count({
      where: {
        importantDates: {
          some: {
            kind: { in: ["exam", "exam_date"] },
            dateIso: { not: null },
          },
        },
      },
    }),
    prisma.dataSource.findMany({
      select: {
        code: true,
        name: true,
        priority: true,
        baseUrl: true,
        enabled: true,
        lastSuccessAt: true,
        lastStatus: true,
        consecutiveFailures: true,
      },
    }),
    prisma.scrapeRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 15,
      include: {
        source: {
          select: { code: true, name: true },
        },
      },
    }),
    prisma.recruitment.findMany({
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: {
        id: true,
        slug: true,
        adNumber: true,
        title: true,
        titleGu: true,
        department: true,
        status: true,
        verificationState: true,
        sourceUrl: true,
        pdfPageEvidence: true,
        updatedAt: true,
        fieldEvidenceJson: true,
        authority: {
          select: {
            code: true,
            name: true,
            nameGu: true,
          },
        },
        importantDates: {
          select: {
            kind: true,
            dateLabel: true,
            dateIso: true,
            certainty: true,
          },
        },
        vacancy: {
          select: { total: true },
        },
        eligibilityRule: {
          select: {
            educationSummary: true,
            minAge: true,
            maxAgeGeneral: true,
          },
        },
        salary: {
          select: { displayLabel: true },
        },
      },
    }),
    prisma.extractionJob.findMany({
      where: { status: "failed" },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        model: true,
        schemaVersion: true,
        status: true,
        attempts: true,
        errorMessage: true,
        confidenceNote: true,
        createdAt: true,
        sourceDocument: {
          select: { url: true },
        },
        recruitment: {
          select: {
            id: true,
            slug: true,
            title: true,
          },
        },
      },
    }),
    prisma.verificationIssue.findMany({
      where: { resolved: false },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        recruitmentId: true,
        field: true,
        severity: true,
        message: true,
        resolved: true,
        createdAt: true,
        recruitment: {
          select: {
            slug: true,
            title: true,
            authority: { select: { code: true } },
          },
        },
      },
    }),
    prisma.verificationIssue.findMany({
      where: { resolved: true },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        recruitmentId: true,
        field: true,
        severity: true,
        message: true,
        resolved: true,
        createdAt: true,
        recruitment: {
          select: {
            slug: true,
            title: true,
            authority: { select: { code: true } },
          },
        },
      },
    }),
    typeof prisma.notificationDispatchQueue?.groupBy === "function"
      ? prisma.notificationDispatchQueue
          .groupBy({
            by: ["status"],
            _count: { status: true },
          })
          .catch((err: unknown) => {
            if (
              typeof err === "object" &&
              err !== null &&
              "code" in err &&
              (err as { code?: string }).code === "P2021"
            ) {
              return [];
            }
            throw err;
          })
      : Promise.resolve([]),
    typeof prisma.pushSubscription?.count === "function"
      ? prisma.pushSubscription
          .count({
            where: { active: true },
          })
          .catch((err: unknown) => {
            if (
              typeof err === "object" &&
              err !== null &&
              "code" in err &&
              (err as { code?: string }).code === "P2021"
            ) {
              return 0;
            }
            throw err;
          })
      : Promise.resolve(0),
  ]);

  // Compute duplicate groups by normalized authority + title or adNumber
  const groupCounts = new Map<string, number>();
  for (const row of allRecruitmentsForDedup) {
    const normalizedTitle = row.title.trim().toLowerCase().replace(/\s+/g, " ");
    const key = `${row.authorityId}::${normalizedTitle}`;
    groupCounts.set(key, (groupCounts.get(key) ?? 0) + 1);
  }
  let duplicateGroupCount = 0;
  for (const count of groupCounts.values()) {
    if (count > 1) duplicateGroupCount += 1;
  }

  const queueCounts = {
    pending: 0,
    sent: 0,
    failed: 0,
    suppressed: 0,
  };
  for (const group of queueStatusGroups) {
    const st = group.status.toLowerCase();
    if (st === "pending") queueCounts.pending = group._count.status;
    else if (st === "sent") queueCounts.sent = group._count.status;
    else if (st === "failed") queueCounts.failed = group._count.status;
    else if (st === "suppressed") queueCounts.suppressed = group._count.status;
  }

  const makeMetric = (
    key: FieldCompletenessMetric["key"],
    labelEn: string,
    labelGu: string,
    count: number
  ): FieldCompletenessMetric => ({
    key,
    labelEn,
    labelGu,
    count,
    total: totalRecruitments,
    percentage: toPercentage(count, totalRecruitments),
  });

  const combinedIssues = [...openIssuesRaw, ...recentResolvedIssuesRaw];

  return {
    dbConfigured: true,
    generatedAt: new Date().toISOString(),
    counts: {
      totalRecruitments,
      activeRecruitments,
      pendingReviewCount,
      failedExtractionCount,
      openIssuesCount,
      duplicateGroupCount,
    },
    fieldCompleteness: {
      vacancies: makeMetric("vacancies", "Vacancies", "ખાલી જગ્યાઓ", vacanciesCount),
      education: makeMetric("education", "Education", "શૈક્ષણિક લાયકાત", educationCount),
      salary: makeMetric("salary", "Salary / Pay Scale", "પગાર ધોરણ", salaryCount),
      fees: makeMetric("fees", "Application Fees", "અરજી ફી", feesCount),
      appStart: makeMetric("appStart", "Application Start", "અરજી શરૂઆત તારીખ", appStartCount),
      appClose: makeMetric("appClose", "Application Close", "અરજી છેલ્લી તારીખ", appCloseCount),
      examDate: makeMetric("examDate", "Exam Date", "પરીક્ષા તારીખ", examDateCount),
    },
    sources: buildSourcesList(dbSources),
    recentRuns: recentRunsRaw.map((run) => ({
      id: run.id,
      sourceCode: run.source.code,
      sourceName: run.source.name,
      startedAt: run.startedAt.toISOString(),
      finishedAt: run.finishedAt ? run.finishedAt.toISOString() : null,
      status: run.status,
      recordsDiscovered: run.recordsDiscovered,
      recordsPublished: run.recordsPublished,
      errorSummary: run.errorSummary,
    })),
    recruitments: topRecruitmentsRaw.map((rec) => ({
      id: rec.id,
      slug: rec.slug,
      adNumber: rec.adNumber,
      title: rec.title,
      titleGu: rec.titleGu,
      department: rec.department,
      status: rec.status,
      verificationState: rec.verificationState,
      sourceUrl: rec.sourceUrl,
      pdfPageEvidence: rec.pdfPageEvidence,
      updatedAt: rec.updatedAt.toISOString(),
      authority: rec.authority,
      importantDates: rec.importantDates,
      vacancy: rec.vacancy,
      eligibilityRule: rec.eligibilityRule,
      salary: rec.salary,
      fieldEvidenceJson: sanitizeFieldEvidence(rec.fieldEvidenceJson),
    })),
    failedExtractions: failedExtractionsRaw.map((job) => ({
      id: job.id,
      model: job.model,
      schemaVersion: job.schemaVersion,
      status: job.status,
      attempts: job.attempts,
      errorMessage: job.errorMessage,
      confidenceNote: job.confidenceNote,
      createdAt: job.createdAt.toISOString(),
      sourceDocumentUrl: job.sourceDocument.url,
      recruitmentId: job.recruitment?.id ?? null,
      recruitmentSlug: job.recruitment?.slug ?? null,
      recruitmentTitle: job.recruitment?.title ?? null,
    })),
    issues: combinedIssues.map((issue) => ({
      id: issue.id,
      recruitmentId: issue.recruitmentId,
      recruitmentSlug: issue.recruitment?.slug ?? null,
      recruitmentTitle: issue.recruitment?.title ?? "General Compliance Report",
      authorityCode: issue.recruitment?.authority.code ?? "GENERAL",
      field: issue.field,
      severity: issue.severity,
      message: issue.message,
      resolved: issue.resolved,
      createdAt: issue.createdAt.toISOString(),
    })),
    notificationSummary: {
      ...queueCounts,
      activeSubscriptionCount,
    },
  };
}
