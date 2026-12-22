import { afterEach, describe, expect, it, mock } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";

type MockSession = {
  user: {
    id: string;
    email?: string | null;
    role?: string | null;
    onboardingCompleted?: boolean;
  };
} | null;

let currentSession: MockSession = null;

mock.module("server-only", () => ({}));
mock.module("@/auth", () => ({
  auth: async () => currentSession,
}));

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(process.cwd(), relPath), "utf8");
}

function makeRequest(
  url: string,
  method: string,
  body?: unknown,
  origin = "https://examahead.in"
): NextRequest {
  const headers: Record<string, string> = {
    host: "examahead.in",
    origin,
  };
  if (body !== undefined) {
    headers["content-type"] = "application/json";
  }
  return new NextRequest(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

const DB_AVAILABLE = isDatabaseConfigured();

describe("Phase 13.12: Admin Panel Auth, CSRF & Compliance Guards", () => {
  afterEach(() => {
    currentSession = null;
  });

  it("enforces 401 unauthenticated across all Phase 13.12 admin APIs", async () => {
    currentSession = null;
    const recruitments = await import("@/app/api/admin/recruitments/route");
    const sources = await import("@/app/api/admin/sources/route");
    const reports = await import("@/app/api/admin/reports/route");
    const notifications = await import("@/app/api/admin/notifications/route");

    expect(
      (await recruitments.GET(makeRequest("https://examahead.in/api/admin/recruitments", "GET")))
        .status
    ).toBe(401);
    expect(
      (
        await recruitments.PATCH(
          makeRequest("https://examahead.in/api/admin/recruitments", "PATCH", {
            id: "rec_1",
            action: "verify",
          })
        )
      ).status
    ).toBe(401);
    expect((await sources.GET()).status).toBe(401);
    expect(
      (
        await sources.POST(
          makeRequest("https://examahead.in/api/admin/sources", "POST", {
            action: "retry_source",
            sourceCode: "GSSSB",
          })
        )
      ).status
    ).toBe(401);
    expect(
      (await reports.GET(makeRequest("https://examahead.in/api/admin/reports", "GET"))).status
    ).toBe(401);
    expect((await notifications.GET()).status).toBe(401);
  });

  it("enforces 403 CSRF on cross-origin mutations for admin APIs", async () => {
    currentSession = {
      user: { id: "user-admin-csrf", email: "admin@examahead.in", role: "ADMIN" },
    };
    const recruitments = await import("@/app/api/admin/recruitments/route");
    const sources = await import("@/app/api/admin/sources/route");
    const reports = await import("@/app/api/admin/reports/route");
    const notifications = await import("@/app/api/admin/notifications/route");

    expect(
      (
        await recruitments.POST(
          makeRequest(
            "https://examahead.in/api/admin/recruitments",
            "POST",
            { title: "Test" },
            "https://evil.example.com"
          )
        )
      ).status
    ).toBe(403);
    expect(
      (
        await sources.POST(
          makeRequest(
            "https://examahead.in/api/admin/sources",
            "POST",
            { action: "retry_source", sourceCode: "GSSSB" },
            "https://evil.example.com"
          )
        )
      ).status
    ).toBe(403);
    expect(
      (
        await reports.PATCH(
          makeRequest(
            "https://examahead.in/api/admin/reports",
            "PATCH",
            { issueId: "issue_1", resolved: true },
            "https://evil.example.com"
          )
        )
      ).status
    ).toBe(403);
    expect(
      (
        await notifications.POST(
          makeRequest(
            "https://examahead.in/api/admin/notifications",
            "POST",
            { action: "cleanup_expired" },
            "https://evil.example.com"
          )
        )
      ).status
    ).toBe(403);
  });

  it("protects /admin/data-health and /admin/materials with requireAdminUser and ReUI-only UI", () => {
    const dataHealthPage = readRepoFile("src/app/(admin)/admin/data-health/page.tsx");
    const materialsPage = readRepoFile("src/app/(admin)/admin/materials/page.tsx");
    const dashboardClient = readRepoFile("src/features/admin/components/admin-dashboard-client.tsx");
    const materialsClient = readRepoFile("src/features/admin/components/admin-materials-client.tsx");

    expect(dataHealthPage).toContain('requireAdminUser("/admin/data-health")');
    expect(materialsPage).toContain('requireAdminUser("/admin/materials")');

    for (const content of [dashboardClient, materialsClient]) {
      expect(content).not.toContain("@/components/ui/");
      expect(content).not.toContain("framer-motion");
      expect(content).not.toContain("recharts");
    }
    expect(dashboardClient).toContain("@/components/reui/");
    expect(materialsClient).toContain("@/components/reui/");
    expect(materialsClient).toContain("MATERIALS_ENABLED");
  });
});

describe.skipIf(!DB_AVAILABLE)(
  "Phase 13.12: Isolated DB Admin Operations & Authenticated Workspace Verification",
  () => {
    const createdUserIds: string[] = [];
    const createdRecruitmentIds: string[] = [];
    const createdAuthorityIds: string[] = [];
    const createdSubscriptionIds: string[] = [];

    afterEach(async () => {
      currentSession = null;
      if (createdSubscriptionIds.length > 0) {
        await prisma.pushSubscription.deleteMany({
          where: { id: { in: createdSubscriptionIds.splice(0) } },
        });
      }
      if (createdRecruitmentIds.length > 0) {
        const ids = createdRecruitmentIds.splice(0);
        await prisma.verificationIssue.deleteMany({ where: { recruitmentId: { in: ids } } });
        await prisma.savedResource.deleteMany({ where: { resourceId: { in: ids } } });
        await prisma.userApplication.deleteMany({ where: { recruitmentId: { in: ids } } });
        await prisma.recruitment.deleteMany({ where: { id: { in: ids } } });
      }
      if (createdAuthorityIds.length > 0) {
        await prisma.recruitingAuthority.deleteMany({
          where: { id: { in: createdAuthorityIds.splice(0) } },
        });
      }
      if (createdUserIds.length > 0) {
        const uids = createdUserIds.splice(0);
        await prisma.savedResource.deleteMany({ where: { userId: { in: uids } } });
        await prisma.userApplication.deleteMany({ where: { userId: { in: uids } } });
        await prisma.user.deleteMany({ where: { id: { in: uids } } });
      }
    });

    it("rejects non-admin authenticated user with 403 across admin APIs", async () => {
      const regularUser = await prisma.user.create({
        data: {
          email: `regular-1312-${Date.now()}@example.com`,
          name: "Regular User",
          role: "user",
          onboardingCompleted: true,
        },
      });
      createdUserIds.push(regularUser.id);

      currentSession = {
        user: {
          id: regularUser.id,
          email: regularUser.email,
          role: "user",
          onboardingCompleted: true,
        },
      };

      const recruitments = await import("@/app/api/admin/recruitments/route");
      const sources = await import("@/app/api/admin/sources/route");
      const reports = await import("@/app/api/admin/reports/route");
      const notifications = await import("@/app/api/admin/notifications/route");

      expect(
        (await recruitments.GET(makeRequest("https://examahead.in/api/admin/recruitments", "GET")))
          .status
      ).toBe(403);
      expect((await sources.GET()).status).toBe(403);
      expect(
        (await reports.GET(makeRequest("https://examahead.in/api/admin/reports", "GET"))).status
      ).toBe(403);
      expect((await notifications.GET()).status).toBe(403);
    });

    it("enforces source compliance (403 on restricted source retry) and omits notification secrets/PII", async () => {
      const adminUser = await prisma.user.create({
        data: {
          email: `admin-1312-${Date.now()}@example.com`,
          name: "Admin User",
          role: "admin",
          onboardingCompleted: true,
        },
      });
      createdUserIds.push(adminUser.id);

      const sub = await prisma.pushSubscription.create({
        data: {
          endpoint: `https://push.example.com/secret-token-${Date.now()}`,
          p256dh: "secret-p256dh-key",
          auth: "secret-auth-key",
          active: true,
          userId: adminUser.id,
        },
      });
      createdSubscriptionIds.push(sub.id);

      currentSession = {
        user: {
          id: adminUser.id,
          email: adminUser.email,
          role: "admin",
          onboardingCompleted: true,
        },
      };

      const sources = await import("@/app/api/admin/sources/route");
      const sourceGetRes = await sources.GET();
      expect(sourceGetRes.status).toBe(200);
      const sourceBody = (await sourceGetRes.json()) as {
        sources: Array<{ code: string }>;
      };
      expect(sourceBody.sources.length).toBe(10);

      // GPSC is RESTRICTED / PERMISSION_REQUIRED under Phase 13.6.1 registry
      const retryRestrictedRes = await sources.POST(
        makeRequest("https://examahead.in/api/admin/sources", "POST", {
          action: "retry_source",
          sourceCode: "GPSC",
        })
      );
      expect(retryRestrictedRes.status).toBe(403);

      const notifications = await import("@/app/api/admin/notifications/route");
      const notifGetRes = await notifications.GET();
      expect(notifGetRes.status).toBe(200);
      const rawNotifJson = await notifGetRes.text();
      expect(rawNotifJson).not.toContain("secret-token-");
      expect(rawNotifJson).not.toContain("secret-p256dh-key");
      expect(rawNotifJson).not.toContain("secret-auth-key");
      expect(rawNotifJson).not.toContain(adminUser.email!);
    });

    it("supports admin recruitment verification, optimistic concurrency, report resolution, and snapshot", async () => {
      const adminUser = await prisma.user.create({
        data: {
          email: `admin-ops-${Date.now()}@example.com`,
          name: "Admin Ops",
          role: "admin",
          onboardingCompleted: true,
        },
      });
      createdUserIds.push(adminUser.id);

      const authority = await prisma.recruitingAuthority.create({
        data: {
          code: `TST${Date.now().toString().slice(-5)}`,
          name: "Test Authority",
          portalUrl: "https://gsssb.gujarat.gov.in",
        },
      });
      createdAuthorityIds.push(authority.id);

      const rec = await prisma.recruitment.create({
        data: {
          slug: `admin-test-rec-${Date.now()}`,
          adNumber: `ADV-${Date.now()}`,
          title: "Junior Clerk Admin Test",
          department: "General Administration",
          authorityId: authority.id,
          sourceUrl: "https://gsssb.gujarat.gov.in/test-notice",
          verificationState: "NEEDS_REVIEW",
          status: "open",
        },
      });
      createdRecruitmentIds.push(rec.id);

      const issue = await prisma.verificationIssue.create({
        data: {
          recruitmentId: rec.id,
          field: "applicationDeadline",
          severity: "MEDIUM",
          message: "Please confirm deadline",
          resolved: false,
        },
      });

      currentSession = {
        user: {
          id: adminUser.id,
          email: adminUser.email,
          role: "admin",
          onboardingCompleted: true,
        },
      };

      // Stale concurrency check
      const recruitments = await import("@/app/api/admin/recruitments/route");
      const stalePatch = await recruitments.PATCH(
        makeRequest("https://examahead.in/api/admin/recruitments", "PATCH", {
          id: rec.id,
          verificationState: "VERIFIED",
          expectedUpdatedAt: "2000-01-01T00:00:00.000Z",
        })
      );
      expect(stalePatch.status).toBe(409);

      // Valid verify
      const validPatch = await recruitments.PATCH(
        makeRequest("https://examahead.in/api/admin/recruitments", "PATCH", {
          id: rec.id,
          verificationState: "VERIFIED",
          reviewNote: "Verified against official PDF",
        })
      );
      expect(validPatch.status).toBe(200);

      const updatedRec = await prisma.recruitment.findUnique({ where: { id: rec.id } });
      expect(updatedRec?.verificationState).toBe("VERIFIED");

      // Resolve report & unpublish
      const reports = await import("@/app/api/admin/reports/route");
      const reportPatch = await reports.PATCH(
        makeRequest("https://examahead.in/api/admin/reports", "PATCH", {
          issueId: issue.id,
          resolved: true,
          resolutionNote: "Confirmed and unpublished",
          unpublishAction: "unpublish",
        })
      );
      expect(reportPatch.status).toBe(200);

      const resolvedIssue = await prisma.verificationIssue.findUnique({ where: { id: issue.id } });
      expect(resolvedIssue?.resolved).toBe(true);

      const { getAdminDashboardSnapshot } = await import(
        "@/server/repositories/admin-repository"
      );
      const snapshot = await getAdminDashboardSnapshot();
      expect(snapshot.dbConfigured).toBe(true);
      expect(snapshot.sources.length).toBe(10);
      expect(snapshot.counts.totalRecruitments).toBeGreaterThanOrEqual(1);
    });

    it("verifies authenticated Phase 13.11 workspace data flow (mocked NextAuth session + real isolated PostgreSQL)", async () => {
      const user = await prisma.user.create({
        data: {
          email: `workspace-1312-${Date.now()}@example.com`,
          name: "Workspace User",
          role: "user",
          onboardingCompleted: true,
        },
      });
      createdUserIds.push(user.id);

      const authority = await prisma.recruitingAuthority.create({
        data: {
          code: `WSP${Date.now().toString().slice(-5)}`,
          name: "Workspace Test Board",
          portalUrl: "https://gsssb.gujarat.gov.in",
        },
      });
      createdAuthorityIds.push(authority.id);

      const rec = await prisma.recruitment.create({
        data: {
          slug: `workspace-rec-${Date.now()}`,
          adNumber: `WSP-${Date.now()}`,
          title: "Office Assistant Workspace Check",
          department: "Revenue",
          authorityId: authority.id,
          sourceUrl: "https://gsssb.gujarat.gov.in/wsp",
          verificationState: "VERIFIED",
          status: "open",
        },
      });
      createdRecruitmentIds.push(rec.id);

      currentSession = {
        user: {
          id: user.id,
          email: user.email,
          role: "user",
          onboardingCompleted: true,
        },
      };

      const bookmarks = await import("@/app/api/workspace/bookmarks/route");
      const saveRes = await bookmarks.POST(
        makeRequest("https://examahead.in/api/workspace/bookmarks", "POST", {
          resourceType: "job",
          resourceId: rec.id,
        })
      );
      expect(saveRes.status).toBe(200);

      const applications = await import("@/app/api/workspace/applications/route");
      const appRes = await applications.POST(
        makeRequest("https://examahead.in/api/workspace/applications", "POST", {
          recruitmentId: rec.id,
          stage: "APPLIED",
          notes: "Submitted online form",
        })
      );
      expect(appRes.status).toBe(200);

      const { listUserSavedResources } = await import(
        "@/server/repositories/recruitment-repository"
      );
      const saved = await listUserSavedResources(user.id);
      expect(saved.jobs.some((j) => j.id === rec.id)).toBe(true);
    });
  }
);
