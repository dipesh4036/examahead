import { afterAll, afterEach, beforeAll, describe, expect, it, mock } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";

let currentSession: {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    onboardingCompleted?: boolean;
  };
} | null = null;

mock.module("server-only", () => ({}));
mock.module("@/auth", () => ({
  auth: async () => currentSession,
}));

import { AppHeader } from "@/components/layout/app-header";
import { GUEST_SHELL_CAPABILITIES, type NavCapabilities } from "@/config/navigation";
import { RegisterForm } from "@/features/auth/components/register-form";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/db";

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(process.cwd(), relPath), "utf8");
}

describe("Phase 13.14: Auth Entry, Public Home & Route Protection Contracts", () => {
  it("AppHeader renders Sign in (/login) and Register (/register) when unauthenticated, and Sign out when authenticated", () => {
    const guestHtml = renderToStaticMarkup(
      createElement(
        PathnameContext.Provider,
        { value: "/" },
        createElement(AppHeader, {
          capabilities: GUEST_SHELL_CAPABILITIES,
          drawerOpen: false,
          onOpenDrawer: () => {},
        })
      )
    );
    expect(guestHtml).toContain("Login");
    expect(guestHtml).toContain('href="/login');
    expect(guestHtml).toContain("Register");
    expect(guestHtml).toContain('href="/register"');
    expect(guestHtml).not.toContain("Sign out");

    const authCaps: NavCapabilities = {
      authenticated: true,
      onboardingCompleted: true,
      isAdmin: false,
      userName: "Asha Patel",
      userEmail: "asha@example.com",
    };
    const authHtml = renderToStaticMarkup(
      createElement(
        PathnameContext.Provider,
        { value: "/dashboard" },
        createElement(AppHeader, {
          capabilities: authCaps,
          drawerOpen: false,
          onOpenDrawer: () => {},
        })
      )
    );
    expect(authHtml).toContain("Sign out");
    expect(authHtml).not.toContain('href="/register"');
  });

  it("enforces requireAuthenticatedUser on all protected application routes", () => {
    const protectedPages = [
      "src/app/(public)/jobs/page.tsx",
      "src/app/(public)/jobs/[slug]/page.tsx",
      "src/app/(public)/updates/page.tsx",
      "src/app/(public)/updates/[slug]/page.tsx",
      "src/app/(public)/exams/page.tsx",
      "src/app/(public)/exams/[slug]/page.tsx",
      "src/app/(public)/exams/calendar/page.tsx",
      "src/app/(public)/preparation/page.tsx",
      "src/app/(public)/preparation/syllabus/page.tsx",
      "src/app/(public)/preparation/papers/page.tsx",
      "src/app/(public)/notifications/page.tsx",
    ];

    for (const file of protectedPages) {
      const source = readRepoFile(file);
      expect(source).toContain("requireAuthenticatedUser");
    }
  });

  it("keeps Public Home (/) and legal/contact routes accessible without requireAuthenticatedUser", () => {
    const publicPages = [
      "src/app/page.tsx",
      "src/app/(public)/privacy-policy/page.tsx",
      "src/app/(public)/terms-and-conditions/page.tsx",
      "src/app/(public)/disclaimer/page.tsx",
      "src/app/(public)/copyright-policy/page.tsx",
      "src/app/(public)/contact/page.tsx",
      "src/app/(public)/report-incorrect-information/page.tsx",
    ];

    for (const file of publicPages) {
      const source = readRepoFile(file);
      expect(source).not.toContain("requireAuthenticatedUser");
    }
  });

  it("/login links to /register and uses Google signIn; /register links to legal pages and /login, enforces consent, and respects publicRegistrationEnabled", () => {
    const loginSource = readRepoFile("src/app/(auth)/login/page.tsx");
    expect(loginSource).toContain('href="/register"');
    expect(loginSource).toContain('signIn("google"');

    const registerPageSource = readRepoFile("src/app/(auth)/register/page.tsx");
    expect(registerPageSource).toContain('href="/privacy-policy"');
    expect(registerPageSource).toContain('href="/terms-and-conditions"');
    expect(registerPageSource).toContain("publicRegistrationEnabled");
    expect(registerPageSource).toContain('formData.get("consent") !== "on"');
    expect(registerPageSource).toContain('signIn("google"');

    const enabledHtml = renderToStaticMarkup(
      createElement(RegisterForm, {
        googleConfigured: true,
        registrationEnabled: true,
        action: async () => {},
      })
    );
    expect(enabledHtml).toContain('name="consent"');
    expect(enabledHtml).toContain('href="/privacy-policy"');
    expect(enabledHtml).toContain('href="/terms-and-conditions"');
    expect(enabledHtml).toContain('href="/login"');

    const disabledHtml = renderToStaticMarkup(
      createElement(RegisterForm, {
        googleConfigured: true,
        registrationEnabled: false,
        action: async () => {},
      })
    );
    expect(disabledHtml).toContain("New registration is currently paused");
    expect(disabledHtml).toContain('href="/login"');
    expect(disabledHtml).not.toContain('name="consent"');
  });

  describe.skipIf(!isDatabaseConfigured())(
    "DB-backed onboarding registration gate & profile/workspace API protection",
    () => {
      let testUserId = "";
      const originalPublicRegistration = process.env.PUBLIC_REGISTRATION_ENABLED;

      beforeAll(async () => {
        const created = await prisma.user.create({
          data: {
            email: `phase13-14-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
            name: "Phase 13.14 Test User",
            onboardingCompleted: false,
          },
          select: { id: true, email: true, name: true },
        });
        testUserId = created.id;
      });

      afterEach(() => {
        currentSession = null;
        if (originalPublicRegistration === undefined) {
          delete process.env.PUBLIC_REGISTRATION_ENABLED;
        } else {
          process.env.PUBLIC_REGISTRATION_ENABLED = originalPublicRegistration;
        }
      });

      afterAll(async () => {
        if (testUserId) {
          await prisma.user.delete({ where: { id: testUserId } }).catch(() => {});
        }
      });

      it("returns 503 on POST /api/onboarding when PUBLIC_REGISTRATION_ENABLED=false and 200 + onboardingCompleted=true when true", async () => {
        const { POST: postOnboarding } = await import("@/app/api/onboarding/route");
        currentSession = {
          user: {
            id: testUserId,
            name: "Phase 13.14 Test User",
            email: "phase13-14@example.com",
            onboardingCompleted: false,
          },
        };

        const validBody = {
          fullName: "Asha Patel",
          reservationCategory: "General",
          gujaratDomicile: true,
          educations: [{ level: "Graduate", degree: "B.E." }],
          privacyConsent: true,
        };

        process.env.PUBLIC_REGISTRATION_ENABLED = "false";
        const disabledRes = await postOnboarding(
          new Request("http://localhost:3000/api/onboarding", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              host: "localhost:3000",
              origin: "http://localhost:3000",
            },
            body: JSON.stringify(validBody),
          })
        );
        expect(disabledRes.status).toBe(503);

        process.env.PUBLIC_REGISTRATION_ENABLED = "true";
        const enabledRes = await postOnboarding(
          new Request("http://localhost:3000/api/onboarding", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              host: "localhost:3000",
              origin: "http://localhost:3000",
            },
            body: JSON.stringify(validBody),
          })
        );
        expect(enabledRes.status).toBe(200);

        const dbUser = await prisma.user.findUnique({
          where: { id: testUserId },
          select: { onboardingCompleted: true },
        });
        expect(dbUser?.onboardingCompleted).toBe(true);
      });

      it("returns 401 for unauthenticated requests to onboarding, profile, and workspace APIs", async () => {
        const { POST: postOnboarding } = await import("@/app/api/onboarding/route");
        const { GET: getProfile } = await import("@/app/api/profile/route");
        const { GET: getApplications } = await import("@/app/api/workspace/applications/route");
        const { GET: getDocuments } = await import("@/app/api/workspace/documents/route");
        currentSession = null;

        const onboardingRes = await postOnboarding(
          new Request("http://localhost:3000/api/onboarding", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              host: "localhost:3000",
              origin: "http://localhost:3000",
            },
            body: JSON.stringify({}),
          })
        );
        expect(onboardingRes.status).toBe(401);

        const profileRes = await getProfile();
        expect(profileRes.status).toBe(401);

        const appsRes = await getApplications();
        expect(appsRes.status).toBe(401);

        const docsRes = await getDocuments();
        expect(docsRes.status).toBe(401);
      });
    }
  );
});
