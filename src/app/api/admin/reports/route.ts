import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getAdminEmails, isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";

const PRIVATE_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
} as const;

const patchReportSchema = z
  .object({
    issueId: z.string().trim().min(1).max(64),
    resolved: z.boolean(),
    resolutionNote: z.string().trim().max(500).optional(),
    unpublishAction: z.enum(["unpublish", "republish"]).optional(),
  })
  .strict();

function jsonResponse(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: PRIVATE_NO_STORE_HEADERS,
  });
}

async function requireAdminApi(options: {
  request?: Request;
  requireSameOrigin?: boolean;
  rateLimitKey: string;
  rateLimitMax: number;
}): Promise<
  | { ok: true; userId: string; actorLabel: string }
  | { ok: false; response: NextResponse }
> {
  if (options.requireSameOrigin && options.request) {
    if (!enforceSameOrigin(options.request)) {
      return {
        ok: false,
        response: jsonResponse({ error: "Forbidden origin" }, 403),
      };
    }
  }

  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: jsonResponse({ error: "Unauthorized" }, 401),
    };
  }

  const adminEmails = getAdminEmails();
  const isEmailAdmin =
    typeof session.user.email === "string" &&
    adminEmails.includes(session.user.email.toLowerCase());

  let isDbAdmin = false;
  if (isDatabaseConfigured()) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });
    isDbAdmin = dbUser?.role === "admin";
  }

  if (!isDbAdmin && !isEmailAdmin) {
    return {
      ok: false,
      response: jsonResponse({ error: "Forbidden" }, 403),
    };
  }

  const rl = await checkDistributedRateLimit(
    `${options.rateLimitKey}:${session.user.id}`,
    options.rateLimitMax
  );
  if (!rl.allowed) {
    return {
      ok: false,
      response: jsonResponse({ error: "Too many requests" }, 429),
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      response: jsonResponse({ error: "Database not configured" }, 503),
    };
  }

  return {
    ok: true,
    userId: session.user.id,
    actorLabel: session.user.email ?? session.user.id,
  };
}

function extractUnpublishStatus(fieldEvidenceJson: unknown): {
  unpublished: boolean;
  action: string | null;
  reason: string | null;
  updatedAt: string | null;
} | null {
  if (
    !fieldEvidenceJson ||
    typeof fieldEvidenceJson !== "object" ||
    Array.isArray(fieldEvidenceJson)
  ) {
    return null;
  }

  const record = fieldEvidenceJson as Record<string, unknown>;
  const raw = record._unpublish;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const unpublish = raw as Record<string, unknown>;
  return {
    unpublished: Boolean(unpublish.unpublished),
    action: typeof unpublish.action === "string" ? unpublish.action : null,
    reason: typeof unpublish.reason === "string" ? unpublish.reason : null,
    updatedAt:
      typeof unpublish.updatedAt === "string" ? unpublish.updatedAt : null,
  };
}

export async function GET(request: NextRequest) {
  const gate = await requireAdminApi({
    rateLimitKey: "admin-reports:get",
    rateLimitMax: 60,
  });
  if (!gate.ok) return gate.response;

  const resolvedParam = request.nextUrl.searchParams.get("resolved");
  const resolvedFilter =
    resolvedParam === "true"
      ? true
      : resolvedParam === "false"
        ? false
        : undefined;

  const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? "100");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(200, Math.max(1, Math.trunc(rawLimit)))
    : 100;

  const rows = await prisma.verificationIssue.findMany({
    where:
      resolvedFilter === undefined ? undefined : { resolved: resolvedFilter },
    orderBy: [{ resolved: "asc" }, { createdAt: "desc" }],
    take: limit,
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
          id: true,
          slug: true,
          title: true,
          adNumber: true,
          fieldEvidenceJson: true,
          authority: {
            select: {
              code: true,
            },
          },
        },
      },
    },
  });

  const issues = rows.map((row) => ({
    id: row.id,
    recruitmentId: row.recruitmentId,
    field: row.field,
    severity: row.severity,
    message: row.message,
    resolved: row.resolved,
    createdAt: row.createdAt.toISOString(),
    recruitment: row.recruitment
      ? {
          id: row.recruitment.id,
          slug: row.recruitment.slug,
          title: row.recruitment.title,
          adNumber: row.recruitment.adNumber,
          authorityCode: row.recruitment.authority.code,
          unpublishStatus: extractUnpublishStatus(
            row.recruitment.fieldEvidenceJson
          ),
        }
      : null,
  }));

  return jsonResponse({ issues }, 200);
}

export async function PATCH(request: Request) {
  const gate = await requireAdminApi({
    request,
    requireSameOrigin: true,
    rateLimitKey: "admin-reports:patch",
    rateLimitMax: 30,
  });
  if (!gate.ok) return gate.response;

  const bodyResult = await readJsonWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  const parsed = patchReportSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonResponse(
      { error: "Validation failed", details: parsed.error.flatten() },
      400
    );
  }

  const { issueId, resolved, resolutionNote, unpublishAction } = parsed.data;
  const nowIso = new Date().toISOString();

  const txResult = await prisma.$transaction(async (tx) => {
    const existingIssue = await tx.verificationIssue.findUnique({
      where: { id: issueId },
      select: {
        id: true,
        recruitmentId: true,
        recruitment: {
          select: {
            id: true,
            fieldEvidenceJson: true,
          },
        },
      },
    });

    if (!existingIssue) {
      return { status: 404 as const, error: "Verification issue not found" };
    }

    const updatedIssue = await tx.verificationIssue.update({
      where: { id: issueId },
      data: { resolved },
      select: {
        id: true,
        recruitmentId: true,
        resolved: true,
      },
    });

    let unpublishStatus: ReturnType<typeof extractUnpublishStatus> = null;

    if (unpublishAction && existingIssue.recruitment) {
      const existingEvidence =
        existingIssue.recruitment.fieldEvidenceJson &&
        typeof existingIssue.recruitment.fieldEvidenceJson === "object" &&
        !Array.isArray(existingIssue.recruitment.fieldEvidenceJson)
          ? (existingIssue.recruitment.fieldEvidenceJson as Record<
              string,
              unknown
            >)
          : {};

      const nextUnpublish = {
        unpublished: unpublishAction === "unpublish",
        action: unpublishAction,
        reason:
          resolutionNote?.trim() ||
          (unpublishAction === "unpublish"
            ? "Unpublished via admin report review"
            : "Republished via admin report review"),
        updatedAt: nowIso,
        updatedBy: gate.actorLabel,
      };

      const nextAdminReview = {
        reviewedBy: gate.actorLabel,
        reviewedAt: nowIso,
        issueId,
        resolved,
        action: unpublishAction,
        note:
          resolutionNote?.trim() ||
          `Report ${issueId} (${unpublishAction})`,
      };

      await tx.recruitment.update({
        where: { id: existingIssue.recruitment.id },
        data: {
          fieldEvidenceJson: {
            ...existingEvidence,
            _adminReview: nextAdminReview,
            _unpublish: nextUnpublish,
          },
        },
      });

      unpublishStatus = {
        unpublished: nextUnpublish.unpublished,
        action: nextUnpublish.action,
        reason: nextUnpublish.reason,
        updatedAt: nextUnpublish.updatedAt,
      };
    }

    return {
      status: 200 as const,
      issue: updatedIssue,
      unpublishStatus,
    };
  });

  if (txResult.status !== 200) {
    return jsonResponse({ error: txResult.error }, txResult.status);
  }

  return jsonResponse(
    {
      ok: true,
      issue: txResult.issue,
      unpublishStatus: txResult.unpublishStatus,
    },
    200
  );
}
