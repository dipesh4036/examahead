import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getAdminEmails, isDatabaseConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { logEvent } from "@/lib/logger";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";
import {
  GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY,
  getSourceComplianceEntry,
  isAutomatedIngestionAllowed,
  isPdfProcessingAllowed,
} from "@/server/compliance/source-registry";
import { runIngestionBatch } from "@/server/ingestion/pipeline";
import type { SourceCode } from "@/server/sources/types";

const SOURCE_CODE_VALUES = [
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
] as const;

const sourceActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("retry_source"),
    sourceCode: z.enum(SOURCE_CODE_VALUES),
  }),
]);

async function requireAdminSession() {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const rl = await checkDistributedRateLimit(
    `admin:sources:${session.user.id}`,
    20
  );
  if (!rl.allowed) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Too many requests" }, { status: 429 }),
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Database not configured" },
        { status: 503 }
      ),
    };
  }

  const adminEmails = getAdminEmails();
  const isEmailAdmin =
    session.user.email !== null &&
    session.user.email !== undefined &&
    adminEmails.includes(session.user.email.toLowerCase());

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (dbUser?.role !== "admin" && !isEmailAdmin) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { ok: true as const, userId: session.user.id };
}

export async function GET() {
  const authResult = await requireAdminSession();
  if (!authResult.ok) {
    return authResult.response;
  }

  const [dataSources, recentRuns, completedJobs, failedJobs, pendingJobs] =
    await Promise.all([
      prisma.dataSource.findMany({
        orderBy: { code: "asc" },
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
      prisma.extractionJob.count({
        where: { status: { in: ["completed", "succeeded"] } },
      }),
      prisma.extractionJob.count({
        where: { status: "failed" },
      }),
      prisma.extractionJob.count({
        where: { status: "pending" },
      }),
    ]);

  const dataSourceByCode = new Map(
    dataSources.map((source) => [source.code, source])
  );

  const sources = Object.values(GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY).map(
    (entry) => {
      const dbSource = dataSourceByCode.get(entry.sourceCode) ?? null;
      return {
        ...entry,
        automatedIngestionAllowed: isAutomatedIngestionAllowed(entry.sourceCode),
        pdfProcessingAllowed: isPdfProcessingAllowed(entry.sourceCode),
        dataSource: dbSource
          ? {
              id: dbSource.id,
              code: dbSource.code,
              name: dbSource.name,
              priority: dbSource.priority,
              baseUrl: dbSource.baseUrl,
              enabled: dbSource.enabled,
              lastSuccessAt: dbSource.lastSuccessAt,
              lastStatus: dbSource.lastStatus,
              consecutiveFailures: dbSource.consecutiveFailures,
            }
          : null,
      };
    }
  );

  const controls = getProductionFeatureControls();

  return NextResponse.json({
    sources,
    recentRuns,
    extractionStats: {
      completed: completedJobs,
      failed: failedJobs,
      pending: pendingJobs,
    },
    controls: {
      sourceIngestionEnabled: controls.sourceIngestionEnabled,
      pdfDownloadEnabled: controls.pdfDownloadEnabled,
      ocrProcessingEnabled: controls.ocrProcessingEnabled,
      geminiProcessingEnabled: controls.geminiProcessingEnabled,
    },
  });
}

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const authResult = await requireAdminSession();
  if (!authResult.ok) {
    return authResult.response;
  }

  const bodyResult = await readJsonWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = sourceActionSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid action", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const sourceCode = parsed.data.sourceCode as SourceCode;

  if (!isAutomatedIngestionAllowed(sourceCode)) {
    const controls = getProductionFeatureControls();
    const compliance = getSourceComplianceEntry(sourceCode);
    const reason = !controls.sourceIngestionEnabled
      ? "Automated ingestion is disabled globally (SOURCE_INGESTION_ENABLED=false)."
      : `Automated ingestion for ${sourceCode} is blocked by compliance policy (automatedAccessPermission=${compliance?.automatedAccessPermission ?? "UNVERIFIED"}). ${compliance?.evidenceAndRestrictions ?? ""}`.trim();

    logEvent("warn", "admin.sources.retry_blocked", {
      sourceCode,
      actorUserId: authResult.userId,
      automatedAccessPermission: compliance?.automatedAccessPermission ?? null,
      sourceIngestionEnabled: controls.sourceIngestionEnabled,
    });

    return NextResponse.json(
      {
        error: reason,
        sourceCode,
        compliance,
      },
      { status: 403 }
    );
  }

  const report = await runIngestionBatch({
    sourceCodes: [sourceCode],
    maxItemsPerSource: 10,
  });

  logEvent("info", "admin.sources.retry_source", {
    sourceCode,
    actorUserId: authResult.userId,
    sourcesSucceeded: report.sourcesSucceeded,
    recordsDiscovered: report.recordsDiscovered,
    recordsStored: report.recordsStored,
  });

  return NextResponse.json({ ok: true, report });
}
