import { afterEach, describe, expect, it, mock } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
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
  headersExtra: Record<string, string> = {}
): Request {
  const headers: Record<string, string> = {
    host: "examahead.in",
    origin: "https://examahead.in",
    ...headersExtra,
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

const DB_AVAILABLE = isDatabaseConfigured();

describe("Phase 13.14: SEO, Placeholder Removal & Security Contracts", () => {
  afterEach(() => {
    currentSession = null;
  });

  it("configures robots.ts to disallow private/admin/auth routes and expose sitemap", async () => {
    const { default: robots } = await import("@/app/robots");
    const result = robots();
    const rule = Array.isArray(result.rules) ? result.rules[0] : result.rules;
    expect(rule.disallow).toContain("/admin");
    expect(rule.disallow).toContain("/me");
    expect(rule.disallow).toContain("/dashboard");
    expect(rule.disallow).toContain("/preparation/materials");
    expect(rule.disallow).toContain("/login");
    expect(rule.disallow).toContain("/settings");
    expect(result.sitemap).toContain("/sitemap.xml");
  });

  it("replaces all P0 plain-text page stubs with real ReUI components", () => {
    const pages = [
      "src/app/(auth)/login/page.tsx",
      "src/app/(auth)/auth/error/page.tsx",
      "src/app/(auth)/onboarding/page.tsx",
      "src/app/(workspace)/me/profile/page.tsx",
      "src/app/(workspace)/settings/page.tsx",
      "src/app/(workspace)/me/documents/page.tsx",
      "src/app/(public)/preparation/page.tsx",
      "src/app/(public)/exams/[slug]/page.tsx",
    ];
    for (const p of pages) {
      const src = readRepoFile(p);
      expect(src).not.toMatch(/return <main>(Login|Onboarding|Settings|Profile|Document Checklist|Preparation|Authentication Error)<\/main>/);
    }
    expect(readRepoFile("src/app/(auth)/login/page.tsx")).toContain("signIn");
    expect(readRepoFile("src/features/workspace/components/profile-settings-client.tsx")).toContain(
      "/api/profile/export"
    );
  });

  it("enforces timing-safe cron auth with private no-store headers on sync and push crons", async () => {
    const syncRoute = await import("@/app/api/cron/sync-sources/route");
    const pushRoute = await import("@/app/api/cron/dispatch-notifications/route");

    const res1 = await syncRoute.GET(
      new Request("https://examahead.in/api/cron/sync-sources", {
        headers: { authorization: "Bearer wrong-secret" },
      })
    );
    expect(res1.status).toBe(401);
    expect(res1.headers.get("cache-control")).toBe("private, no-store");

    const res2 = await pushRoute.POST(
      new Request("https://examahead.in/api/cron/dispatch-notifications", {
        method: "POST",
        headers: { authorization: "Bearer wrong-secret" },
      })
    );
    expect(res2.status).toBe(401);
    expect(res2.headers.get("cache-control")).toBe("private, no-store");
  });

  it("blocks unauthenticated PATCH/DELETE on push subscriptions without auth secret", async () => {
    currentSession = null;
    if (!DB_AVAILABLE) return;

    const pushSub = await import("@/app/api/notifications/push/subscribe/route");
    const patchRes = await pushSub.PATCH(
      makeRequest("https://examahead.in/api/notifications/push/subscribe", "PATCH", {
        endpoint: "https://fcm.googleapis.com/fcm/send/example-endpoint",
        language: "gu",
      })
    );
    expect(patchRes.status).toBe(401);

    const delRes = await pushSub.DELETE(
      makeRequest("https://examahead.in/api/notifications/push/subscribe", "DELETE", {
        endpoint: "https://fcm.googleapis.com/fcm/send/example-endpoint",
      })
    );
    expect(delRes.status).toBe(401);
  });
});

describe.skipIf(!DB_AVAILABLE)(
  "Phase 13.14: Isolated DB Compliance & Data Health Guards",
  () => {
    const createdUserIds: string[] = [];

    afterEach(async () => {
      currentSession = null;
      if (createdUserIds.length > 0) {
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds.splice(0) } } });
      }
    });

    it("blocks retry_source for restricted GPSC in /api/admin/data-health with 403", async () => {
      const admin = await prisma.user.create({
        data: {
          email: `admin-1314-${Date.now()}@example.com`,
          name: "Admin 13.14",
          role: "admin",
          onboardingCompleted: true,
        },
      });
      createdUserIds.push(admin.id);

      currentSession = {
        user: {
          id: admin.id,
          email: admin.email,
          role: "admin",
          onboardingCompleted: true,
        },
      };

      const dataHealth = await import("@/app/api/admin/data-health/route");
      const res = await dataHealth.POST(
        makeRequest("https://examahead.in/api/admin/data-health", "POST", {
          action: "retry_source",
          sourceCode: "GPSC",
        })
      );
      expect(res.status).toBe(403);
    });
  }
);
