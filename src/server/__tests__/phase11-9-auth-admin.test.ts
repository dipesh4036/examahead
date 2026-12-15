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
  test("login-view and auth/error do not expose env secret names or developer phase strings", () => {
    const loginView = readRepoFile(
      "src/features/auth/components/login-view.tsx"
    );
    expect(loginView).toContain("useUiPreferences");
    expect(loginView).not.toContain("DATABASE_URL");
    expect(loginView).not.toContain("AUTH_SECRET");
    expect(loginView).not.toContain("AUTH_GOOGLE_ID");
    expect(loginView).not.toContain("Phase 08");

    const authErrorPage = readRepoFile("src/app/(auth)/auth/error/page.tsx");
    expect(authErrorPage).not.toContain("DATABASE_URL");
    expect(authErrorPage).not.toContain("AUTH_SECRET");
    expect(authErrorPage).not.toContain("Error code:");
  });

  test("onboarding-wizard supports shared EN/GU locale and does not invent category/domicile defaults", () => {
    const wizard = readRepoFile(
      "src/features/onboarding/components/onboarding-wizard.tsx"
    );
    expect(wizard).toContain("useUiPreferences");
    expect(wizard).toContain('reservationCategory: ""');
    expect(wizard).toContain("gujaratDomicile: null");
    expect(wizard).toContain("focusField(");
  });

  test("admin data-health checks res.ok, renders runs/issues, and requires source evidence before VERIFIED", () => {
    const adminView = readRepoFile(
      "src/features/admin/components/data-health-view.tsx"
    );
    expect(adminView).toContain("if (!res.ok)");
    expect(adminView).toContain("Recent Sync Runs");
    expect(adminView).toContain("Open Verification Issues");
    expect(adminView).toContain("Confirm Evidence Verification");

    const adminApi = readRepoFile("src/app/api/admin/data-health/route.ts");
    expect(adminApi).toContain("Cannot mark VERIFIED without an official source URL");
    expect(adminApi).toContain("status: 404");
    expect(adminApi).toContain("status: 403");
    expect(adminApi).toContain("status: 401");
  });

  test("mobile header hides wordmark below 480px to prevent 390px control overlap", () => {
    const header = readRepoFile("src/components/layout/app-header.tsx");
    expect(header).toContain("max-[480px]:hidden");
    expect(header).toContain("flex-1");
  });
});
