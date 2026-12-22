import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getAdminEmails, isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";
import { isAutomatedIngestionAllowed } from "@/server/compliance/source-registry";
import { logEvent } from "@/lib/logger";
import { runIngestionBatch } from "@/server/ingestion/pipeline";
import type { SourceCode } from "@/server/sources/types";

const adminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("retry_source"),
    sourceCode: z.enum(["OJAS", "GPSC", "GPSC_OJAS", "GSSSB", "GPSSB"]),
  }),
  z.object({
    action: z.literal("verify_recruitment"),
    recruitmentId: z.string().min(1),
    expectedUpdatedAt: z.string().datetime().optional(),
    reviewNote: z.string().max(300).optional(),
  }),
]);

function hasQualityFieldEvidence(
  fieldEvidenceJson: unknown,
  pdfPageEvidence: string | null,
  docCount: number
): boolean {
  if (Array.isArray(fieldEvidenceJson)) {
    const hasCorroboratedEntry = fieldEvidenceJson.some(
      (entry) =>
        entry &&
        typeof entry === "object" &&
        "status" in entry &&
        (entry.status === "verified" || entry.status === "corroborated")
    );
    if (hasCorroboratedEntry) return true;
  } else if (fieldEvidenceJson && typeof fieldEvidenceJson === "object") {
    const entries = Object.entries(fieldEvidenceJson).filter(
      ([k]) => k !== "_adminReview"
    );
    const hasVerifiedField = entries.some(([, v]) => {
      if (v && typeof v === "object" && "status" in v) {
        return v.status === "verified" || v.status === "corroborated";
      }
      return false;
    });
    if (hasVerifiedField) return true;
  }

  return Boolean(pdfPageEvidence && pdfPageEvidence.trim() && docCount > 0);
}

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(`admin:${session.user.id}`, 15);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const adminEmails = getAdminEmails();
  const isEmailAdmin =
    session.user.email !== null &&
    session.user.email !== undefined &&
    adminEmails.includes(session.user.email.toLowerCase());

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured" },
      { status: 503 }
    );
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (dbUser?.role !== "admin" && !isEmailAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const bodyResult = await readJsonWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }
  const parsed = adminActionSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  if (parsed.data.action === "retry_source") {
    const sourceCode = parsed.data.sourceCode as SourceCode;
    if (!isAutomatedIngestionAllowed(sourceCode)) {
      logEvent("warn", "admin.data_health.retry_blocked", {
        sourceCode,
        actorUserId: session.user.id,
      });
      return NextResponse.json(
        {
          error: `Automated ingestion is disabled or restricted for ${sourceCode} under Phase 13.6.1 compliance policy.`,
        },
        { status: 403 }
      );
    }
    const report = await runIngestionBatch({
      sourceCodes: [sourceCode],
      maxItemsPerSource: 10,
    });
    logEvent("info", "admin.data_health.retry_source", {
      sourceCode,
      actorUserId: session.user.id,
      sourcesSucceeded: report.sourcesSucceeded,
    });
    return NextResponse.json({ ok: true, report });
  }

  const verifyPayload = parsed.data;
  const reviewedAt = new Date().toISOString();
  const reviewedBy = session.user.email ?? session.user.id;

  const txResult = await prisma.$transaction(async (tx) => {
    const [rec, docCount, unresolvedIssues] = await Promise.all([
      tx.recruitment.findUnique({
        where: { id: verifyPayload.recruitmentId },
        select: {
          id: true,
          sourceUrl: true,
          pdfPageEvidence: true,
          fieldEvidenceJson: true,
          updatedAt: true,
        },
      }),
      tx.recruitmentDocument.count({
        where: { recruitmentId: verifyPayload.recruitmentId },
      }),
      tx.verificationIssue.count({
        where: { recruitmentId: verifyPayload.recruitmentId, resolved: false },
      }),
    ]);

    if (!rec) {
      return { status: 404 as const, error: "Recruitment record not found." };
    }
    if (!rec.sourceUrl && docCount === 0) {
      return {
        status: 400 as const,
        error:
          "Cannot mark VERIFIED without an official source URL or attached source document.",
      };
    }
    if (!hasQualityFieldEvidence(rec.fieldEvidenceJson, rec.pdfPageEvidence, docCount)) {
      return {
        status: 400 as const,
        error:
          "Cannot mark VERIFIED without corroborated field-level evidence or PDF page reference with an attached official document.",
      };
    }
    if (unresolvedIssues > 0) {
      return {
        status: 409 as const,
        error: `Cannot mark VERIFIED while ${unresolvedIssues} unresolved verification issue(s) remain.`,
      };
    }

    const existingEvidence =
      rec.fieldEvidenceJson &&
      typeof rec.fieldEvidenceJson === "object" &&
      !Array.isArray(rec.fieldEvidenceJson)
        ? (rec.fieldEvidenceJson as Record<string, unknown>)
        : {};

    const updated = await tx.recruitment.updateMany({
      where: {
        id: verifyPayload.recruitmentId,
        ...(verifyPayload.expectedUpdatedAt
          ? { updatedAt: new Date(verifyPayload.expectedUpdatedAt) }
          : {}),
      },
      data: {
        verificationState: "VERIFIED",
        fieldEvidenceJson: {
          ...existingEvidence,
          _adminReview: {
            reviewedBy,
            reviewedAt,
            note: verifyPayload.reviewNote?.trim() || "Evidence reviewed",
          },
        },
      },
    });

    if (updated.count === 0) {
      return {
        status: 409 as const,
        error:
          "Record was modified since you loaded it. Refresh and review the latest revision.",
      };
    }

    return { status: 200 as const };
  });

  if (txResult.status !== 200) {
    return NextResponse.json(
      { error: txResult.error },
      { status: txResult.status }
    );
  }

  return NextResponse.json({
    ok: true,
    verificationState: "VERIFIED",
    reviewedBy,
    reviewedAt,
  });
}
