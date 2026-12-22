import { afterEach, describe, expect, it, mock } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db";
import { getTodayIstIso } from "@/lib/dates";
import { isDatabaseConfigured } from "@/lib/env";
import { APPLICATION_STAGE_META } from "@/config/applications";
import { listUserSavedResources } from "@/server/repositories/recruitment-repository";
import { queueWorkspaceRemindersForUser } from "@/server/notifications/workspace-reminders";

type MockSession = {
  user: { id: string; onboardingCompleted?: boolean };
} | null;

let currentSession: MockSession = null;

mock.module("server-only", () => ({}));
mock.module("@/auth", () => ({
  auth: async () => currentSession,
}));

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(process.cwd(), relPath), "utf8");
}

function makeSameOriginRequest(
  url: string,
  method: string,
  body?: unknown
): Request {
  const headers: Record<string, string> = {
    host: "examahead.in",
    origin: "https://examahead.in",
  };
  if (body !== undefined) {
    headers["content-type"] = "application/json";
  }
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

function makeCrossOriginRequest(
  url: string,
  method: string,
  body?: unknown
): Request {
  return new Request(url, {
    method,
    headers: {
      host: "examahead.in",
      origin: "https://evil.example.com",
      "content-type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

const DB_AVAILABLE = isDatabaseConfigured();

describe("Phase 13.11: Unauthorized Access & CSRF Guards", () => {
  afterEach(() => {
    currentSession = null;
  });

  it("rejects unauthenticated requests with 401 across workspace APIs", async () => {
    currentSession = null;
    const bookmarks = await import("@/app/api/workspace/bookmarks/route");
    const applications = await import("@/app/api/workspace/applications/route");
    const notifications = await import("@/app/api/workspace/notifications/route");
    const reminders = await import("@/app/api/workspace/reminders/route");

    expect((await bookmarks.GET()).status).toBe(401);
    expect(
      (
        await bookmarks.POST(
          makeSameOriginRequest("https://examahead.in/api/workspace/bookmarks", "POST", {
            resourceType: "job",
            resourceId: "rec-1",
          })
        )
      ).status
    ).toBe(401);

    expect((await applications.GET()).status).toBe(401);
    expect(
      (
        await applications.POST(
          makeSameOriginRequest("https://examahead.in/api/workspace/applications", "POST", {
            recruitmentId: "rec-1",
            stage: "interested",
          })
        )
      ).status
    ).toBe(401);
    expect(
      (
        await applications.DELETE(
          makeSameOriginRequest(
            "https://examahead.in/api/workspace/applications?id=app-1",
            "DELETE"
          )
        )
      ).status
    ).toBe(401);

    expect((await notifications.GET()).status).toBe(401);
    expect(
      (
        await notifications.PATCH(
          makeSameOriginRequest("https://examahead.in/api/workspace/notifications", "PATCH", {
            action: "mark_all_read",
          })
        )
      ).status
    ).toBe(401);

    expect(
      (
        await reminders.POST(
          makeSameOriginRequest("https://examahead.in/api/workspace/reminders", "POST")
        )
      ).status
    ).toBe(401);
  });

  it("blocks cross-origin mutations with 403", async () => {
    currentSession = { user: { id: "user-a", onboardingCompleted: true } };
    const bookmarks = await import("@/app/api/workspace/bookmarks/route");
    const applications = await import("@/app/api/workspace/applications/route");
    const notifications = await import("@/app/api/workspace/notifications/route");
    const reminders = await import("@/app/api/workspace/reminders/route");

    expect(
      (
        await bookmarks.POST(
          makeCrossOriginRequest("https://examahead.in/api/workspace/bookmarks", "POST", {
            resourceType: "job",
            resourceId: "rec-1",
          })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await applications.POST(
          makeCrossOriginRequest("https://examahead.in/api/workspace/applications", "POST", {
            recruitmentId: "rec-1",
            stage: "applied",
          })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await notifications.PATCH(
          makeCrossOriginRequest("https://examahead.in/api/workspace/notifications", "PATCH", {
            action: "mark_all_read",
          })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await reminders.POST(
          makeCrossOriginRequest("https://examahead.in/api/workspace/reminders", "POST")
        )
      ).status
    ).toBe(403);
  });
});

describe.skipIf(!DB_AVAILABLE)(
  "Phase 13.11: Isolated DB Ownership, Bookmarks, Applications & Reminders",
  () => {
    const createdUserIds: string[] = [];
    const createdRecIds: string[] = [];
    const createdDedupKeys: string[] = [];

    afterEach(async () => {
      currentSession = null;
      if (createdDedupKeys.length > 0) {
        await prisma.notificationDispatchQueue.deleteMany({
          where: { dedupKey: { in: createdDedupKeys.splice(0) } },
        });
      }
      if (createdUserIds.length > 0) {
        await prisma.user.deleteMany({
          where: { id: { in: createdUserIds.splice(0) } },
        });
      }
      if (createdRecIds.length > 0) {
        await prisma.recruitment.deleteMany({
          where: { id: { in: createdRecIds.splice(0) } },
        });
      }
    });

    it("preserves closed recruitment bookmarks, enforces cross-account isolation, and tracks application transitions", async () => {
      const ts = Date.now();
      const userA = await prisma.user.create({
        data: { email: `p1311-a-${ts}@example.com`, onboardingCompleted: true },
      });
      const userB = await prisma.user.create({
        data: { email: `p1311-b-${ts}@example.com`, onboardingCompleted: true },
      });
      createdUserIds.push(userA.id, userB.id);

      const auth = await prisma.recruitingAuthority.upsert({
        where: { code: "GSSSB" },
        update: {},
        create: {
          code: "GSSSB",
          name: "Gujarat Subordinate Service Selection Board",
          portalUrl: "https://gsssb.gujarat.gov.in",
        },
      });

      const closedRec = await prisma.recruitment.create({
        data: {
          authorityId: auth.id,
          slug: `p1311-closed-${ts}`,
          adNumber: `990/${ts}`,
          title: "GSSSB Closed Recruitment Bookmark Test",
          department: "General Administration",
          status: "closed",
          sourceUrl: "https://gsssb.gujarat.gov.in/Notification",
          verificationState: "VERIFIED",
        },
      });
      createdRecIds.push(closedRec.id);

      const bookmarks = await import("@/app/api/workspace/bookmarks/route");
      const applications = await import("@/app/api/workspace/applications/route");

      // User A saves closed recruitment bookmark
      currentSession = { user: { id: userA.id, onboardingCompleted: true } };
      const saveRes = await bookmarks.POST(
        makeSameOriginRequest("https://examahead.in/api/workspace/bookmarks", "POST", {
          resourceType: "job",
          resourceId: closedRec.id,
        })
      );
      expect(saveRes.status).toBe(200);
      expect(((await saveRes.json()) as { saved: boolean }).saved).toBe(true);

      // Closed recruitment bookmark is preserved in listUserSavedResources
      const savedList = await listUserSavedResources(userA.id);
      expect(savedList.jobs.some((j) => j.id === closedRec.id)).toBe(true);

      // User A creates application & transitions stage
      const appCreate = await applications.POST(
        makeSameOriginRequest("https://examahead.in/api/workspace/applications", "POST", {
          recruitmentId: closedRec.id,
          stage: "applied",
          appliedDateIso: "2026-12-22",
          notes: "Private note for User A",
        })
      );
      expect(appCreate.status).toBe(200);
      const appData = (await appCreate.json()) as { application: { id: string } };

      // User A rejects notes > 1000 chars
      const longNoteRes = await applications.POST(
        makeSameOriginRequest("https://examahead.in/api/workspace/applications", "POST", {
          recruitmentId: closedRec.id,
          stage: "applied",
          notes: "x".repeat(1001),
        })
      );
      expect(longNoteRes.status).toBe(400);

      // User B cannot see or delete User A's application (404 ownership check)
      currentSession = { user: { id: userB.id, onboardingCompleted: true } };
      const userBApps = (await (await applications.GET()).json()) as { items: unknown[] };
      expect(userBApps.items).toHaveLength(0);

      const crossDelete = await applications.DELETE(
        makeSameOriginRequest(
          `https://examahead.in/api/workspace/applications?id=${appData.application.id}`,
          "DELETE"
        )
      );
      expect(crossDelete.status).toBe(404);
    });

    it("deduplicates workspace reminders and suppresses restricted records", async () => {
      const ts = Date.now();
      const user = await prisma.user.create({
        data: { email: `p1311-rem-${ts}@example.com`, onboardingCompleted: true },
      });
      createdUserIds.push(user.id);

      const gsssb = await prisma.recruitingAuthority.upsert({
        where: { code: "GSSSB" },
        update: {},
        create: {
          code: "GSSSB",
          name: "GSSSB",
          portalUrl: "https://gsssb.gujarat.gov.in",
        },
      });
      const gpsc = await prisma.recruitingAuthority.upsert({
        where: { code: "GPSC" },
        update: {},
        create: {
          code: "GPSC",
          name: "GPSC",
          portalUrl: "https://gpsc.gujarat.gov.in",
        },
      });

      const futureDate = getTodayIstIso();
      const openRec = await prisma.recruitment.create({
        data: {
          authorityId: gsssb.id,
          slug: `p1311-open-${ts}`,
          adNumber: `991/${ts}`,
          title: "GSSSB Open Reminder Test",
          department: "General Administration",
          status: "open",
          sourceUrl: "https://gsssb.gujarat.gov.in/Notification",
          verificationState: "VERIFIED",
          importantDates: {
            create: { kind: "application_close", dateIso: futureDate },
          },
        },
      });
      const restrictedRec = await prisma.recruitment.create({
        data: {
          authorityId: gpsc.id,
          slug: `p1311-gpsc-${ts}`,
          adNumber: `992/${ts}`,
          title: "GPSC Restricted Reminder Test",
          department: "General Administration",
          status: "open",
          sourceUrl: "https://gpsc.gujarat.gov.in",
          verificationState: "VERIFIED",
          importantDates: {
            create: { kind: "application_close", dateIso: futureDate },
          },
        },
      });
      createdRecIds.push(openRec.id, restrictedRec.id);
      createdDedupKeys.push(
        `workspace:${user.id}:${openRec.id}:app_deadline:${futureDate}`
      );

      await prisma.savedResource.createMany({
        data: [
          { userId: user.id, resourceType: "job", resourceId: openRec.id },
          { userId: user.id, resourceType: "job", resourceId: restrictedRec.id },
        ],
      });

      const first = await queueWorkspaceRemindersForUser(user.id);
      expect(first.queuedCount).toBe(0);
      expect(first.suppressedCount).toBeGreaterThanOrEqual(2);
      expect(first.createdUserNotifications).toBe(0);

      const second = await queueWorkspaceRemindersForUser(user.id);
      expect(second.queuedCount).toBe(0);
      expect(second.suppressedCount).toBeGreaterThanOrEqual(2);
      expect(second.createdUserNotifications).toBe(0);
    });
  }
);

describe("Phase 13.11: Workspace Route Guards, Disclaimer & ReUI Contracts", () => {
  it("enforces requireOnboardedUser on /me/saved, /me/applications, and /dashboard", () => {
    expect(readRepoFile("src/app/(workspace)/me/saved/page.tsx")).toContain(
      'requireOnboardedUser("/me/saved")'
    );
    expect(readRepoFile("src/app/(workspace)/me/applications/page.tsx")).toContain(
      'requireOnboardedUser("/me/applications")'
    );
    expect(readRepoFile("src/app/(workspace)/dashboard/page.tsx")).toContain(
      'requireOnboardedUser("/dashboard")'
    );
  });

  it("includes explicit government non-submission disclaimer in ApplicationsTrackerClient", () => {
    const tracker = readRepoFile(
      "src/features/workspace/components/applications-tracker-client.tsx"
    );
    expect(tracker).toContain(
      "Personal tracker only — applications are never submitted to"
    );
    expect(Object.keys(APPLICATION_STAGE_META)).toContain("interested");
    expect(Object.keys(APPLICATION_STAGE_META)).toContain("selected");
  });

  it("uses ReUI components only and avoids KPI/stats bloat in PersonalWorkspaceClient", () => {
    const workspace = readRepoFile(
      "src/features/workspace/components/personal-workspace-client.tsx"
    );
    expect(workspace).toContain("@/components/reui/frame");
    expect(workspace).toContain("@/components/reui/badge");
    expect(workspace).not.toContain("@/components/ui/");
    expect(workspace).not.toContain("kpi");
  });
});
