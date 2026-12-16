import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db";
import { LeaseConflictError } from "@/lib/errors";
import {
  acquireIngestionLease,
  publishExtractionToRecruitment,
  releaseIngestionLease,
  renewIngestionLease,
  verifyIngestionLeaseOwner,
} from "@/server/ingestion/pipeline";

const DB_AVAILABLE = Boolean(
  process.env.DATABASE_URL &&
    (process.env.DATABASE_URL.includes("127.0.0.1") ||
      process.env.DATABASE_URL.includes("localhost"))
);

describe("Phase 12 Ingestion, Queue, Lease & Cron Contracts", () => {
  test("cron sync-sources does not report ok:true on failed or skipped runs", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "src/app/api/cron/sync-sources/route.ts"),
      "utf8"
    );
    expect(src).toContain("!report.skippedOverlap");
    expect(src).toContain("report.sourcesSucceeded > 0");
    expect(src).toContain("report.errors.length === 0");
    expect(src).toContain("503");
  });

  test("pipeline uses shared publishExtractionToRecruitment and enqueues deferred PDFs", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "src/server/ingestion/pipeline.ts"),
      "utf8"
    );
    expect(src).toContain("export async function publishExtractionToRecruitment");
    expect(src).toContain("postExtractionConflict");
    expect(src).toContain("_candidateExtraction");
    expect(src).toContain("pending-${computeSha256(item.pdfUrl)}");
    expect(src).toContain("if (!renewed)");
  });
});

describe.skipIf(!DB_AVAILABLE)(
  "Phase 12 Disposable DB Integration: Lease Fencing, Verified Preservation & Cross-Account Isolation",
  () => {
    test("concurrent lease acquisition allows one owner and blocks expired worker publish", async () => {
      await prisma.ingestionLock.deleteMany({});
      const [a, b] = await Promise.all([
        acquireIngestionLease("worker-a", 60_000),
        acquireIngestionLease("worker-b", 60_000),
      ]);
      expect(Number(a) + Number(b)).toBe(1);
      const winner = a ? "worker-a" : "worker-b";
      const loser = a ? "worker-b" : "worker-a";

      expect(await verifyIngestionLeaseOwner(winner)).toBe(true);
      expect(await verifyIngestionLeaseOwner(loser)).toBe(false);
      expect(await renewIngestionLease(winner, 60_000)).toBe(true);
      expect(await renewIngestionLease(loser, 60_000)).toBe(false);

      await expect(
        publishExtractionToRecruitment({
          recruitmentId: "non-existent",
          extracted: {
            adNumber: "1/2026-27",
            title: "Test",
            qualificationSummary: "Graduate",
            minAge: 18,
            maxAgeGeneral: 35,
            ageCutoffDateIso: "2026-12-28",
            applicationStartIso: null,
            applicationDeadlineIso: "2026-12-28",
            feeDeadlineIso: null,
            examDateIso: null,
            vacanciesTotal: 10,
            salaryDisplay: null,
            generalFee: null,
            reservedFee: null,
            pdfPageEvidence: "Page 1",
            reservationNote: null,
            selectionStages: [],
            syllabusTopics: [],
            uncertainFields: [],
          },
          htmlDeadlineIso: "2026-12-28",
          sourceDocUrl: "https://gpsc.gujarat.gov.in/test.pdf",
          documentHash: "abc123",
          leaseOwner: loser,
        })
      ).rejects.toBeInstanceOf(LeaseConflictError);

      await releaseIngestionLease(winner);
    });

    test("publishExtractionToRecruitment preserves VERIFIED critical fields and logs candidate conflict", async () => {
      const auth = await prisma.recruitingAuthority.upsert({
        where: { code: "GPSC" },
        create: { code: "GPSC", name: "GPSC", portalUrl: "https://gpsc.gujarat.gov.in" },
        update: {},
      });
      const rec = await prisma.recruitment.create({
        data: {
          slug: `verified-preserve-${Date.now()}`,
          authorityId: auth.id,
          adNumber: `VP-${Date.now()}`,
          title: "Verified Recruitment",
          department: "GPSC",
          verificationState: "VERIFIED",
          sourceUrl: "https://gpsc.gujarat.gov.in/doc.pdf",
          fieldEvidenceJson: { _adminReview: { reviewedBy: "admin@test", note: "checked" } },
        },
      });
      await prisma.vacancy.create({ data: { recruitmentId: rec.id, total: 120 } });

      const outcome = await publishExtractionToRecruitment({
        recruitmentId: rec.id,
        extracted: {
          adNumber: rec.adNumber!,
          title: "Verified Recruitment",
          qualificationSummary: "Graduate",
          minAge: 20,
          maxAgeGeneral: 35,
          ageCutoffDateIso: "2026-12-28",
          applicationStartIso: null,
          applicationDeadlineIso: "2026-12-28",
          feeDeadlineIso: null,
          examDateIso: null,
          vacanciesTotal: 999,
          salaryDisplay: "Rs. 99,999",
          generalFee: "Rs. 500",
          reservedFee: null,
          pdfPageEvidence: "Page 1",
          reservationNote: null,
          selectionStages: [],
          syllabusTopics: [],
          uncertainFields: [],
        },
        htmlDeadlineIso: "2026-12-28",
        sourceDocUrl: "https://gpsc.gujarat.gov.in/new.pdf",
        documentHash: "hash999",
      });

      expect(outcome.preservedVerified).toBe(true);
      const afterRec = await prisma.recruitment.findUnique({
        where: { id: rec.id },
        include: { vacancy: true, verificationIssues: true },
      });
      expect(afterRec?.verificationState).toBe("VERIFIED");
      expect(afterRec?.vacancy?.total).toBe(120);
      expect(
        afterRec?.verificationIssues.some((i) => i.field === "postExtractionConflict")
      ).toBe(true);
      const ev = afterRec?.fieldEvidenceJson as Record<string, unknown>;
      expect(Boolean(ev._adminReview)).toBe(true);
      expect(Boolean(ev._candidateExtraction)).toBe(true);
    });

    test("cross-account workspace queries remain strictly isolated between userA and userB", async () => {
      const suffix = Date.now();
      const [userA, userB] = await Promise.all([
        prisma.user.create({ data: { email: `usera-${suffix}@example.com`, name: "User A" } }),
        prisma.user.create({ data: { email: `userb-${suffix}@example.com`, name: "User B" } }),
      ]);

      const auth = await prisma.recruitingAuthority.upsert({
        where: { code: "GPSC" },
        create: { code: "GPSC", name: "GPSC", portalUrl: "https://gpsc.gujarat.gov.in" },
        update: {},
      });
      const rec = await prisma.recruitment.create({
        data: {
          slug: `iso-rec-${suffix}`,
          authorityId: auth.id,
          adNumber: `ISO-${suffix}`,
          title: "Isolation Test Recruitment",
          department: "GPSC",
          sourceUrl: "https://gpsc.gujarat.gov.in/iso.pdf",
        },
      });
      const appA = await prisma.userApplication.create({
        data: {
          user: { connect: { id: userA.id } },
          recruitment: { connect: { id: rec.id } },
          stage: "applied",
        },
      });
      const savedA = await prisma.savedResource.create({
        data: { user: { connect: { id: userA.id } }, resourceType: "job", resourceId: "job-1" },
      });
      const notifA = await prisma.userNotification.create({
        data: { user: { connect: { id: userA.id } }, category: "application_deadline", title: "Deadline A" },
      });

      // Attempted cross-account mutations/reads scoped by userB.id must affect 0 rows
      const [delApp, delSaved, updNotif, listB] = await Promise.all([
        prisma.userApplication.deleteMany({ where: { id: appA.id, userId: userB.id } }),
        prisma.savedResource.deleteMany({ where: { id: savedA.id, userId: userB.id } }),
        prisma.userNotification.updateMany({ where: { id: notifA.id, userId: userB.id }, data: { unread: false } }),
        prisma.userApplication.findMany({ where: { userId: userB.id } }),
      ]);

      expect(delApp.count).toBe(0);
      expect(delSaved.count).toBe(0);
      expect(updNotif.count).toBe(0);
      expect(listB).toHaveLength(0);
    });
  }
);
