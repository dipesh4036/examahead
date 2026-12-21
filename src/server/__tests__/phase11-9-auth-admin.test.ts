import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { sanitizeCallbackUrl } from "@/lib/security";

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(process.cwd(), relPath), "utf8");
}

describe("Phase 11.9: Auth Redirect & Loop Guards", () => {
  test("sanitizeCallbackUrl rejects external, backslash, protocol-relative, and looping auth URLs", () => {
    expect(sanitizeCallbackUrl("/jobs?authority=GPSC")).toBe(
      "/jobs?authority=GPSC"
    );
    expect(sanitizeCallbackUrl("/me/applications")).toBe("/me/applications");
    expect(sanitizeCallbackUrl("https://evil.example/phish")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("//evil.example")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/%5cevil")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/login")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/login?callbackUrl=/jobs")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/auth/error?error=AccessDenied")).toBe(
      "/dashboard"
    );
  });
});

describe("Phase 11.9: Auth, Onboarding, Admin & Mobile Header Contracts", () => {
  test("login and auth/error pages do not expose env secret names or developer phase strings", () => {
    const loginPage = readRepoFile("src/app/(auth)/login/page.tsx");
    expect(loginPage).not.toContain("DATABASE_URL");
    expect(loginPage).not.toContain("AUTH_SECRET");
    expect(loginPage).not.toContain("AUTH_GOOGLE_ID");
    expect(loginPage).not.toContain("Phase 08");

    const authErrorPage = readRepoFile("src/app/(auth)/auth/error/page.tsx");
    expect(authErrorPage).not.toContain("DATABASE_URL");
    expect(authErrorPage).not.toContain("AUTH_SECRET");
    expect(authErrorPage).not.toContain("Error code:");
  });

  test("onboarding route enforces session redirect and schema does not invent category/domicile defaults", () => {
    const onboardingPage = readRepoFile("src/app/(auth)/onboarding/page.tsx");
    expect(onboardingPage).toContain("getOptionalSessionUser");
    expect(onboardingPage).toContain("/login?callbackUrl=%2Fonboarding");

    const schemaSrc = readRepoFile("src/features/onboarding/schema.ts");
    expect(schemaSrc).toContain("reservationCategory");
    expect(schemaSrc).toContain("gujaratDomicile");
  });

  test("admin data-health route requires admin and API requires source evidence before VERIFIED", () => {
    const adminPage = readRepoFile("src/app/(admin)/admin/data-health/page.tsx");
    expect(adminPage).toContain("requireAdminUser");
    expect(adminPage).toContain("index: false");

    const adminApi = readRepoFile("src/app/api/admin/data-health/route.ts");
    expect(adminApi).toContain("Cannot mark VERIFIED without an official source URL");
    expect(adminApi).toContain("status: 404");
    expect(adminApi).toContain("status: 403");
    expect(adminApi).toContain("status: 401");
  });

  test("root layout imports Tailwind globals.css without ThemeProvider and homepage renders public dashboard shell", () => {
    const rootLayout = readRepoFile("src/app/layout.tsx");
    expect(rootLayout).toContain("./globals.css");
    expect(rootLayout).not.toContain("ThemeProvider");
    const homePage = readRepoFile("src/app/page.tsx");
    expect(homePage).toContain("ServerApplicationShell");
    expect(homePage).toContain("HomeOverviewDashboard");
  });
});
