import { prisma } from "../src/lib/db";
import { classifyItemKind } from "../src/server/sources/adapters";
import { normalizeAdNumber } from "../src/server/ingestion/pipeline";

function formatIst(d: Date): string {
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "medium",
  });
}

async function main() {
  const now = new Date();
  const audit = await prisma.$transaction(
    async (tx) => {
      const [
        sources,
        locks,
        jobGroups,
        oldestPendingJob,
        exhaustedJobsCount,
        recruitments,
        updatesCount,
        unlinkedUpdatesCount,
        examsCount,
        syllabusCount,
        papersCount,
        calEventsCount,
      ] = await Promise.all([
        tx.dataSource.findMany({
          orderBy: { priority: "asc" },
          select: {
            code: true,
            lastStatus: true,
            lastSuccessAt: true,
            consecutiveFailures: true,
          },
        }),
        tx.ingestionLock.findMany({
          select: { id: true, owner: true, acquiredAt: true, expiresAt: true },
        }),
        tx.extractionJob.groupBy({
          by: ["status"],
          _count: { _all: true },
        }),
        tx.extractionJob.findFirst({
          where: { status: { in: ["pending", "failed"] } },
          orderBy: { createdAt: "asc" },
          select: { id: true, status: true, attempts: true, createdAt: true },
        }),
        tx.extractionJob.count({
          where: { status: "failed", attempts: { gte: 5 } },
        }),
        tx.recruitment.findMany({
          select: {
            id: true,
            slug: true,
            adNumber: true,
            title: true,
            status: true,
            verificationState: true,
            sourceUrl: true,
            pdfPageEvidence: true,
            fieldEvidenceJson: true,
            authority: { select: { code: true } },
            importantDates: { select: { kind: true, dateIso: true, certainty: true } },
            _count: {
              select: {
                documents: true,
                verificationIssues: { where: { resolved: false } },
              },
            },
          },
        }),
        tx.recruitmentUpdate.count(),
        tx.recruitmentUpdate.count({ where: { recruitmentId: null } }),
        tx.exam.count(),
        tx.syllabus.count(),
        tx.questionPaper.count(),
        tx.calendarEvent.count(),
      ]);

      const byVerificationState: Record<string, number> = {};
      const byAuthority: Record<string, number> = {};
      const nonRecruitmentIds: Array<{ id: string; adNumber: string | null; classifiedAs: string; title: string }> = [];
      const missingDeadlineIds: string[] = [];
      const missingDocsIds: string[] = [];
      const verifiedWithoutEvidenceIds: string[] = [];
      const verifiedWithOpenIssuesIds: string[] = [];
      const adNumberBuckets = new Map<string, string[]>();

      for (const rec of recruitments) {
        byVerificationState[rec.verificationState] =
          (byVerificationState[rec.verificationState] ?? 0) + 1;
        byAuthority[rec.authority.code] = (byAuthority[rec.authority.code] ?? 0) + 1;

        const kind = classifyItemKind(rec.title);
        if (kind !== "recruitment") {
          nonRecruitmentIds.push({
            id: rec.id,
            adNumber: rec.adNumber,
            classifiedAs: kind,
            title: rec.title.slice(0, 80),
          });
        }

        const hasClose = rec.importantDates.some((d) => d.kind === "application_close");
        if (!hasClose && rec.status === "open") {
          missingDeadlineIds.push(rec.id);
        }

        if (rec._count.documents === 0) {
          missingDocsIds.push(rec.id);
        }

        if (rec.verificationState === "VERIFIED") {
          const ev = rec.fieldEvidenceJson;
          const hasCorroborated =
            Boolean(ev && typeof ev === "object" && !Array.isArray(ev)) &&
            Object.entries(ev as Record<string, unknown>).some(
              ([k, v]) =>
                k !== "_adminReview" &&
                k !== "_candidateExtraction" &&
                typeof v === "object" &&
                v !== null &&
                ((v as { status?: string }).status === "verified" ||
                  (v as { status?: string }).status === "corroborated")
            );
          const hasPageAndDoc = Boolean(rec.pdfPageEvidence?.trim()) && rec._count.documents > 0;
          if (!hasCorroborated && !hasPageAndDoc) {
            verifiedWithoutEvidenceIds.push(rec.id);
          }
          if (rec._count.verificationIssues > 0) {
            verifiedWithOpenIssuesIds.push(rec.id);
          }
        }

        const normAd = normalizeAdNumber(rec.adNumber);
        if (normAd) {
          const key = `${rec.authority.code}::${normAd}`;
          const arr = adNumberBuckets.get(key) ?? [];
          arr.push(rec.id);
          adNumberBuckets.set(key, arr);
        }
      }

      const duplicateAdGroups = Array.from(adNumberBuckets.entries())
        .filter(([, ids]) => ids.length > 1)
        .map(([key, ids]) => ({ key, ids }));

      return {
        auditedAtUtc: now.toISOString(),
        auditedAtIst: formatIst(now),
        sources,
        locks: locks.map((l) => ({
          id: l.id,
          expired: l.expiresAt <= now,
          acquiredAt: l.acquiredAt.toISOString(),
          expiresAt: l.expiresAt.toISOString(),
        })),
        extractionQueue: {
          byStatus: Object.fromEntries(jobGroups.map((g) => [g.status, g._count._all])),
          oldestPendingCreatedAt: oldestPendingJob?.createdAt.toISOString() ?? null,
          exhaustedJobsCount,
        },
        counts: {
          recruitments: recruitments.length,
          updates: updatesCount,
          unlinkedUpdates: unlinkedUpdatesCount,
          exams: examsCount,
          syllabus: syllabusCount,
          questionPapers: papersCount,
          calendarEvents: calEventsCount,
        },
        byVerificationState,
        byAuthority,
        anomalies: {
          nonRecruitmentCount: nonRecruitmentIds.length,
          nonRecruitmentSample: nonRecruitmentIds.slice(0, 20),
          missingDeadlineOnOpenCount: missingDeadlineIds.length,
          missingDeadlineOnOpenIds: missingDeadlineIds.slice(0, 20),
          missingDocsCount: missingDocsIds.length,
          verifiedWithoutEvidenceCount: verifiedWithoutEvidenceIds.length,
          verifiedWithoutEvidenceIds,
          verifiedWithOpenIssuesCount: verifiedWithOpenIssuesIds.length,
          verifiedWithOpenIssuesIds,
          duplicateAdGroups,
        },
      };
    },
    { isolationLevel: "ReadCommitted" }
  );

  console.log(JSON.stringify(audit, null, 2));
}

main()
  .catch((err) => {
    console.error("AUDIT_ERROR:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
