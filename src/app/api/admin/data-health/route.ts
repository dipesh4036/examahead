import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getAdminEmails, isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";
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
    const report = await runIngestionBatch({
      sourceCodes: [parsed.data.sourceCode as SourceCode],
      maxItemsPerSource: 10,
    });
    return NextResponse.json({ ok: true, report });
  }

  const [rec, docCount, unresolvedIssues] = await Promise.all([
    prisma.recruitment.findUnique({
      where: { id: parsed.data.recruitmentId },
      select: {
        id: true,
        sourceUrl: true,
        pdfPageEvidence: true,
        fieldEvidenceJson: true,
        updatedAt: true,
      },
    }),
    prisma.recruitmentDocument.count({
      where: { recruitmentId: parsed.data.recruitmentId },
    }),
    prisma.verificationIssue.count({
      where: { recruitmentId: parsed.data.recruitmentId, resolved: false },
    }),
  ]);
  if (!rec) {
    return NextResponse.json(
      { error: "Recruitment record not found." },
      { status: 404 }
    );
  }
  if (!rec.sourceUrl && docCount === 0) {
    return NextResponse.json(
      {
        error:
          "Cannot mark VERIFIED without an official source URL or attached source document.",
      },
      { status: 400 }
    );
  }
  const hasFieldEvidence =
    Boolean(rec.pdfPageEvidence && rec.pdfPageEvidence.trim()) ||
    Boolean(
      rec.fieldEvidenceJson &&
        typeof rec.fieldEvidenceJson === "object" &&
        !Array.isArray(rec.fieldEvidenceJson) &&
        Object.keys(rec.fieldEvidenceJson).length > 0
    );
  if (!hasFieldEvidence) {
    return NextResponse.json(
      {
        error:
          "Cannot mark VERIFIED without extracted field-level evidence or PDF page reference.",
      },
      { status: 400 }
    );
  }
  if (unresolvedIssues > 0) {
    return NextResponse.json(
      {
        error: `Cannot mark VERIFIED while ${unresolvedIssues} unresolved verification issue(s) remain.`,
      },
      { status: 409 }
    );
  }

  const reviewedAt = new Date().toISOString();
  const reviewedBy = session.user.email ?? session.user.id;
  const existingEvidence =
    rec.fieldEvidenceJson &&
    typeof rec.fieldEvidenceJson === "object" &&
    !Array.isArray(rec.fieldEvidenceJson)
      ? (rec.fieldEvidenceJson as Record<string, unknown>)
      : {};

  const updated = await prisma.recruitment.updateMany({
    where: {
      id: parsed.data.recruitmentId,
      ...(parsed.data.expectedUpdatedAt
        ? { updatedAt: new Date(parsed.data.expectedUpdatedAt) }
        : {}),
    },
    data: {
      verificationState: "VERIFIED",
      fieldEvidenceJson: {
        ...existingEvidence,
        _adminReview: {
          reviewedBy,
          reviewedAt,
          note: parsed.data.reviewNote?.trim() || "Evidence reviewed",
        },
      },
    },
  });

  if (updated.count === 0) {
    return NextResponse.json(
      {
        error:
          "Record was modified since you loaded it. Refresh and review the latest revision.",
      },
      { status: 409 }
    );
  }

  return NextResponse.json({
    ok: true,
    verificationState: "VERIFIED",
    reviewedBy,
    reviewedAt,
  });
}
