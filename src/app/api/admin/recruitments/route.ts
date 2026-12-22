import type { Prisma, RecordVerificationState } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getAdminEmails, isDatabaseConfigured } from "@/lib/env";
import { logEvent } from "@/lib/logger";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";
import { isSourceAllowedForPublicPublication } from "@/server/compliance/source-registry";
import { normalizeAdNumber } from "@/server/ingestion/pipeline";
import { isAllowedOfficialUrl } from "@/server/sources/http-client";

const VALID_VERIFICATION_STATES = [
  "PENDING",
  "VERIFIED",
  "NEEDS_REVIEW",
  "FAILED",
  "ARCHIVED",
] as const;

const getQuerySchema = z.object({
  q: z.string().trim().max(200).optional().default(""),
  state: z
    .enum([...VALID_VERIFICATION_STATES, "ALL"])
    .optional()
    .default("ALL"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
});

const createRecruitmentSchema = z.object({
  authorityCode: z.string().trim().min(2).max(32),
  adNumber: z.string().trim().min(1).max(80),
  title: z.string().trim().min(2).max(300),
  titleGu: z.string().trim().max(300).optional().nullable(),
  department: z.string().trim().min(1).max(200).optional().default("Government of Gujarat"),
  departmentGu: z.string().trim().max(200).optional().nullable(),
  jobClass: z.number().int().min(1).max(4).optional().nullable(),
  employmentType: z.string().trim().max(60).optional().nullable(),
  status: z.string().trim().max(40).optional().default("open"),
  publishedAtIso: z.string().trim().max(40).optional().nullable(),
  sourceUrl: z.string().trim().url().max(1000),
  pdfPageEvidence: z.string().trim().max(200).optional().nullable(),
  description: z.string().trim().max(10_000).optional().nullable(),
  vacanciesTotal: z.number().int().min(0).max(1_000_000).optional(),
  educationSummary: z.string().trim().max(2000).optional().nullable(),
  applicationDeadlineIso: z.string().trim().max(40).optional().nullable(),
  verificationState: z
    .enum(["PENDING", "NEEDS_REVIEW", "VERIFIED"])
    .optional()
    .default("PENDING"),
  allowRestrictedSource: z.boolean().optional().default(false),
  reviewNote: z.string().trim().max(500).optional(),
});

const patchRecruitmentSchema = z
  .object({
    id: z.string().trim().min(1).optional(),
    recruitmentId: z.string().trim().min(1).optional(),
    expectedUpdatedAt: z.string().datetime().optional(),
    title: z.string().trim().min(2).max(300).optional(),
    titleGu: z.string().trim().max(300).nullable().optional(),
    status: z.string().trim().min(1).max(40).nullable().optional(),
    vacanciesTotal: z.number().int().min(0).max(1_000_000).optional(),
    educationSummary: z.string().trim().max(2000).nullable().optional(),
    applicationDeadlineIso: z.string().trim().max(40).nullable().optional(),
    verificationState: z
      .enum(["VERIFIED", "NEEDS_REVIEW", "REJECTED"])
      .optional(),
    reviewNote: z.string().trim().max(500).optional(),
  })
  .refine((data) => Boolean(data.id ?? data.recruitmentId), {
    message: "Either id or recruitmentId is required",
  });

interface AdminReviewEntry {
  action: "create" | "update";
  reviewedBy: string;
  reviewedAt: string;
  note: string;
  decision?: string;
  previousVerificationState?: RecordVerificationState;
  newVerificationState?: RecordVerificationState;
  changedFields?: string[];
}

type AdminAuthResult =
  | { ok: true; userId: string; actor: string }
  | { ok: false; response: NextResponse };

async function requireAdminSession(
  request: Request,
  options: {
    requireSameOrigin: boolean;
    rateLimitKeyPrefix: string;
    rateLimitMax: number;
  }
): Promise<AdminAuthResult> {
  if (options.requireSameOrigin && !enforceSameOrigin(request)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden origin" }, { status: 403 }),
    };
  }

  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const rl = await checkDistributedRateLimit(
    `${options.rateLimitKeyPrefix}:${session.user.id}`,
    options.rateLimitMax
  );
  if (!rl.allowed) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Too many requests" }, { status: 429 }),
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Database is not configured in this environment." },
        { status: 503 }
      ),
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, email: true },
  });

  const adminEmails = getAdminEmails();
  const resolvedEmail = (dbUser?.email ?? session.user.email ?? "").toLowerCase();
  const isEmailAdmin =
    resolvedEmail.length > 0 && adminEmails.includes(resolvedEmail);

  if (dbUser?.role !== "admin" && !isEmailAdmin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return {
    ok: true,
    userId: session.user.id,
    actor: dbUser?.email ?? session.user.email ?? session.user.id,
  };
}

function appendAdminReviewEvidence(
  existingJson: unknown,
  entry: AdminReviewEntry
): Prisma.InputJsonValue {
  const baseEvidence: Record<string, unknown> =
    existingJson &&
    typeof existingJson === "object" &&
    !Array.isArray(existingJson)
      ? { ...(existingJson as Record<string, unknown>) }
      : {};

  const existingHistory = Array.isArray(baseEvidence._adminReviewHistory)
    ? [...baseEvidence._adminReviewHistory]
    : baseEvidence._adminReview &&
        typeof baseEvidence._adminReview === "object" &&
        !Array.isArray(baseEvidence._adminReview)
      ? [baseEvidence._adminReview]
      : [];

  existingHistory.push(entry);

  return {
    ...baseEvidence,
    _adminReview: entry,
    _adminReviewHistory: existingHistory,
  } as unknown as Prisma.InputJsonValue;
}

function toUrlSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const recruitmentSelect = {
  id: true,
  slug: true,
  adNumber: true,
  title: true,
  titleGu: true,
  department: true,
  departmentGu: true,
  jobClass: true,
  employmentType: true,
  status: true,
  publishedAtIso: true,
  verificationState: true,
  sourceUrl: true,
  pdfPageEvidence: true,
  fieldEvidenceJson: true,
  createdAt: true,
  updatedAt: true,
  authority: {
    select: {
      id: true,
      code: true,
      name: true,
      nameGu: true,
    },
  },
  vacancy: {
    select: {
      total: true,
      general: true,
      ews: true,
      sebc: true,
      sc: true,
      st: true,
    },
  },
  eligibilityRule: {
    select: {
      educationSummary: true,
      minAge: true,
      maxAgeGeneral: true,
      cutoffDateIso: true,
    },
  },
  importantDates: {
    select: {
      id: true,
      kind: true,
      dateLabel: true,
      dateIso: true,
      certainty: true,
    },
    orderBy: { kind: "asc" as const },
  },
} satisfies Prisma.RecruitmentSelect;

export async function GET(request: Request) {
  const authResult = await requireAdminSession(request, {
    requireSameOrigin: false,
    rateLimitKeyPrefix: "admin:recruitments:read",
    rateLimitMax: 60,
  });
  if (!authResult.ok) return authResult.response;

  const url = new URL(request.url);
  const parsedQuery = getQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? undefined,
    state: url.searchParams.get("state") ?? undefined,
    page: url.searchParams.get("page") ?? undefined,
    pageSize: url.searchParams.get("pageSize") ?? undefined,
  });

  if (!parsedQuery.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsedQuery.error.flatten() },
      { status: 400 }
    );
  }

  const { q, state, page, pageSize } = parsedQuery.data;
  const where: Prisma.RecruitmentWhereInput = {};

  if (state !== "ALL") {
    where.verificationState = state;
  }

  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { titleGu: { contains: q, mode: "insensitive" } },
      { adNumber: { contains: q, mode: "insensitive" } },
      { department: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { authority: { code: { contains: q, mode: "insensitive" } } },
      { authority: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const skip = (page - 1) * pageSize;

  const [total, items, allForDuplicates] = await Promise.all([
    prisma.recruitment.count({ where }),
    prisma.recruitment.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ updatedAt: "desc" }],
      select: recruitmentSelect,
    }),
    prisma.recruitment.findMany({
      select: {
        id: true,
        slug: true,
        adNumber: true,
        title: true,
        verificationState: true,
        updatedAt: true,
        authority: { select: { code: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
    }),
  ]);

  const groupMap = new Map<
    string,
    {
      key: string;
      authorityCode: string;
      normalizedAdNumber: string;
      records: Array<{
        id: string;
        slug: string;
        adNumber: string;
        title: string;
        verificationState: RecordVerificationState;
        updatedAt: Date;
      }>;
    }
  >();

  for (const row of allForDuplicates) {
    const authorityCode = row.authority.code.toUpperCase();
    const normalizedAdNumber =
      normalizeAdNumber(row.adNumber) ?? row.adNumber.trim().toUpperCase();
    const key = `${authorityCode}::${normalizedAdNumber}`;
    const existing = groupMap.get(key);
    const summary = {
      id: row.id,
      slug: row.slug,
      adNumber: row.adNumber,
      title: row.title,
      verificationState: row.verificationState,
      updatedAt: row.updatedAt,
    };

    if (!existing) {
      groupMap.set(key, {
        key,
        authorityCode,
        normalizedAdNumber,
        records: [summary],
      });
    } else {
      existing.records.push(summary);
    }
  }

  const duplicateGroups = Array.from(groupMap.values())
    .filter((group) => group.records.length > 1)
    .map((group) => ({
      ...group,
      count: group.records.length,
    }));

  return NextResponse.json({
    ok: true,
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
    duplicateGroups,
  });
}

export async function POST(request: Request) {
  const authResult = await requireAdminSession(request, {
    requireSameOrigin: true,
    rateLimitKeyPrefix: "admin:recruitments:write",
    rateLimitMax: 30,
  });
  if (!authResult.ok) return authResult.response;

  const bodyResult = await readJsonWithLimit(request, 32_768);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = createRecruitmentSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const authorityCode = data.authorityCode.toUpperCase();

  if (!isAllowedOfficialUrl(data.sourceUrl)) {
    return NextResponse.json(
      {
        error:
          "sourceUrl must be an allowed official HTTPS government domain.",
      },
      { status: 400 }
    );
  }

  if (
    !isSourceAllowedForPublicPublication(authorityCode) &&
    !data.allowRestrictedSource
  ) {
    return NextResponse.json(
      {
        error: `Source ${authorityCode} is restricted under compliance policy unless explicitly allowed.`,
      },
      { status: 403 }
    );
  }

  const authority = await prisma.recruitingAuthority.findUnique({
    where: { code: authorityCode },
    select: { id: true, code: true },
  });

  if (!authority) {
    return NextResponse.json(
      { error: `Unknown recruiting authority: ${authorityCode}` },
      { status: 404 }
    );
  }

  const normalizedAd = normalizeAdNumber(data.adNumber) ?? data.adNumber.trim();
  const existingByKey = await prisma.recruitment.findUnique({
    where: {
      authorityId_adNumber: {
        authorityId: authority.id,
        adNumber: normalizedAd,
      },
    },
    select: { id: true },
  });

  if (existingByKey) {
    return NextResponse.json(
      {
        error: `Recruitment already exists for ${authorityCode} adNumber ${normalizedAd}.`,
      },
      { status: 409 }
    );
  }

  const baseSlug =
    toUrlSlug(`${authorityCode}-${normalizedAd}-${data.title}`) ||
    toUrlSlug(`${authorityCode}-${Date.now()}`);
  const slugCollision = await prisma.recruitment.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });
  const slug = slugCollision
    ? `${baseSlug.slice(0, 68)}-${Date.now().toString(36)}`
    : baseSlug;

  const reviewedAt = new Date().toISOString();
  const reviewEvidence = appendAdminReviewEvidence(null, {
    action: "create",
    reviewedBy: authResult.actor,
    reviewedAt,
    note: data.reviewNote?.trim() || "Created via admin recruitment management",
    newVerificationState: data.verificationState,
  });

  const created = await prisma.$transaction(async (tx) => {
    const rec = await tx.recruitment.create({
      data: {
        slug,
        authorityId: authority.id,
        adNumber: normalizedAd,
        title: data.title,
        titleGu: data.titleGu ?? null,
        department: data.department,
        departmentGu: data.departmentGu ?? null,
        jobClass: data.jobClass ?? null,
        employmentType: data.employmentType ?? null,
        status: data.status,
        publishedAtIso: data.publishedAtIso ?? null,
        verificationState: data.verificationState,
        sourceUrl: data.sourceUrl,
        pdfPageEvidence: data.pdfPageEvidence ?? null,
        description: data.description ?? null,
        fieldEvidenceJson: reviewEvidence,
      },
      select: { id: true },
    });

    if (data.vacanciesTotal !== undefined) {
      await tx.vacancy.create({
        data: {
          recruitmentId: rec.id,
          total: data.vacanciesTotal,
        },
      });
    }

    if (data.educationSummary !== undefined) {
      await tx.eligibilityRule.create({
        data: {
          recruitmentId: rec.id,
          educationSummary: data.educationSummary,
        },
      });
    }

    if (data.applicationDeadlineIso) {
      await tx.importantDate.create({
        data: {
          recruitmentId: rec.id,
          kind: "application_close",
          dateIso: data.applicationDeadlineIso,
          certainty: "confirmed",
        },
      });
    }

    return tx.recruitment.findUniqueOrThrow({
      where: { id: rec.id },
      select: recruitmentSelect,
    });
  });

  logEvent("info", "admin.recruitments.created", {
    recruitmentId: created.id,
    authorityCode,
    adNumber: normalizedAd,
    actorUserId: authResult.userId,
  });

  return NextResponse.json({ ok: true, recruitment: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const authResult = await requireAdminSession(request, {
    requireSameOrigin: true,
    rateLimitKeyPrefix: "admin:recruitments:write",
    rateLimitMax: 30,
  });
  if (!authResult.ok) return authResult.response;

  const bodyResult = await readJsonWithLimit(request, 32_768);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = patchRecruitmentSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const targetId = (payload.id ?? payload.recruitmentId)!;
  const reviewedAt = new Date().toISOString();

  const txResult = await prisma.$transaction(async (tx) => {
    const existing = await tx.recruitment.findUnique({
      where: { id: targetId },
      select: {
        id: true,
        slug: true,
        verificationState: true,
        fieldEvidenceJson: true,
        updatedAt: true,
      },
    });

    if (!existing) {
      return { status: 404 as const, error: "Recruitment record not found." };
    }

    if (
      payload.expectedUpdatedAt &&
      existing.updatedAt.getTime() !== new Date(payload.expectedUpdatedAt).getTime()
    ) {
      return {
        status: 409 as const,
        error:
          "Record was modified since you loaded it. Refresh and review the latest revision.",
      };
    }

    const mappedVerificationState: RecordVerificationState =
      payload.verificationState === "REJECTED"
        ? "ARCHIVED"
        : payload.verificationState ?? existing.verificationState;

    const changedFields: string[] = [];
    const updateData: Prisma.RecruitmentUpdateManyMutationInput = {};

    if (payload.title !== undefined) {
      updateData.title = payload.title;
      changedFields.push("title");
    }
    if (payload.titleGu !== undefined) {
      updateData.titleGu = payload.titleGu;
      changedFields.push("titleGu");
    }
    if (payload.status !== undefined) {
      updateData.status = payload.status;
      changedFields.push("status");
    }
    if (payload.verificationState !== undefined) {
      updateData.verificationState = mappedVerificationState;
      changedFields.push("verificationState");
    }
    if (payload.vacanciesTotal !== undefined) changedFields.push("vacanciesTotal");
    if (payload.educationSummary !== undefined) changedFields.push("educationSummary");
    if (payload.applicationDeadlineIso !== undefined) {
      changedFields.push("applicationDeadlineIso");
    }

    updateData.fieldEvidenceJson = appendAdminReviewEvidence(
      existing.fieldEvidenceJson,
      {
        action: "update",
        reviewedBy: authResult.actor,
        reviewedAt,
        note:
          payload.reviewNote?.trim() ||
          (payload.verificationState
            ? `Verification decision: ${payload.verificationState}`
            : "Updated via admin recruitment management"),
        ...(payload.verificationState ? { decision: payload.verificationState } : {}),
        previousVerificationState: existing.verificationState,
        newVerificationState: mappedVerificationState,
        changedFields,
      }
    );

    const updated = await tx.recruitment.updateMany({
      where: {
        id: existing.id,
        ...(payload.expectedUpdatedAt ? { updatedAt: existing.updatedAt } : {}),
      },
      data: updateData,
    });

    if (updated.count === 0) {
      return {
        status: 409 as const,
        error:
          "Record was modified since you loaded it. Refresh and review the latest revision.",
      };
    }

    if (payload.vacanciesTotal !== undefined) {
      await tx.vacancy.upsert({
        where: { recruitmentId: existing.id },
        create: {
          recruitmentId: existing.id,
          total: payload.vacanciesTotal,
        },
        update: {
          total: payload.vacanciesTotal,
        },
      });
    }

    if (payload.educationSummary !== undefined) {
      await tx.eligibilityRule.upsert({
        where: { recruitmentId: existing.id },
        create: {
          recruitmentId: existing.id,
          educationSummary: payload.educationSummary,
        },
        update: {
          educationSummary: payload.educationSummary,
        },
      });
    }

    if (payload.applicationDeadlineIso !== undefined) {
      const existingDeadline = await tx.importantDate.findFirst({
        where: {
          recruitmentId: existing.id,
          kind: "application_close",
        },
        select: { id: true },
      });

      if (existingDeadline) {
        await tx.importantDate.update({
          where: { id: existingDeadline.id },
          data: {
            dateIso: payload.applicationDeadlineIso,
            certainty: payload.applicationDeadlineIso ? "confirmed" : "unannounced",
          },
        });
      } else if (payload.applicationDeadlineIso) {
        await tx.importantDate.create({
          data: {
            recruitmentId: existing.id,
            kind: "application_close",
            dateIso: payload.applicationDeadlineIso,
            certainty: "confirmed",
          },
        });
      }
    }

    const recruitment = await tx.recruitment.findUniqueOrThrow({
      where: { id: existing.id },
      select: recruitmentSelect,
    });

    return { status: 200 as const, recruitment };
  });

  if (txResult.status !== 200) {
    return NextResponse.json(
      { error: txResult.error },
      { status: txResult.status }
    );
  }

  logEvent("info", "admin.recruitments.updated", {
    recruitmentId: txResult.recruitment.id,
    verificationState: txResult.recruitment.verificationState,
    actorUserId: authResult.userId,
  });

  return NextResponse.json({
    ok: true,
    recruitment: txResult.recruitment,
  });
}
