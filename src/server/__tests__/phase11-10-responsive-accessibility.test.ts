import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { EMPTY_PROFILE } from "@/features/dashboard/context/workspace-api";

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(process.cwd(), relPath), "utf8");
}

describe("Phase 11.10: Profile Unknown State & Admin Verification P0 Guards", () => {
  test("EMPTY_PROFILE does not fabricate General category, Gujarat domicile, or languages", () => {
    expect(EMPTY_PROFILE.category).toBe("");
    expect(EMPTY_PROFILE.gujaratDomicile).toBeNull();
    expect(EMPTY_PROFILE.languages).toBe("");
  });

  test("admin API validates sourceCode enum and blocks VERIFIED when unresolved issues remain", () => {
    const adminApi = readRepoFile("src/app/api/admin/data-health/route.ts");
    expect(adminApi).toContain(
      'z.enum(["OJAS", "GPSC", "GPSC_OJAS", "GSSSB", "GPSSB"])'
    );
    expect(adminApi).toContain("unresolved verification issue(s) remain");
    expect(adminApi).toContain("status: 409");
    expect(adminApi).not.toContain("verificationIssue.updateMany");
  });
});

describe("Phase 11.10: Responsive & WCAG 2.2 AA Regression Guards", () => {
  test("language switcher aria-labels satisfy WCAG 2.5.3 Label in Name", () => {
    for (const file of [
      "src/components/layout/app-header.tsx",
      "src/features/auth/components/login-view.tsx",
      "src/features/auth/components/auth-error-view.tsx",
      "src/features/onboarding/components/onboarding-wizard.tsx",
    ]) {
      const src = readRepoFile(file);
      expect(src).toContain("ગુજરાતી — Switch language to Gujarati");
      expect(src).toContain("English — Switch language to English");
    }
  });

  test("auth-error-view exposes main landmark and h1, and globals.css protects sticky focus", () => {
    const authErr = readRepoFile(
      "src/features/auth/components/auth-error-view.tsx"
    );
    expect(authErr).toContain("<main");
    expect(authErr).toContain("<h1");

    const css = readRepoFile("src/app/globals.css");
    expect(css).toContain("scroll-padding-top:");
    expect(css).toContain("scroll-padding-bottom:");
  });

  test("calendar compacts mobile filters and applications prioritizes empty state", () => {
    const cal = readRepoFile(
      "src/features/calendar/components/exam-calendar-view.tsx"
    );
    expect(cal).toContain("mobileFiltersOpen");
    expect(cal).toContain("aria-expanded={mobileFiltersOpen}");

    const apps = readRepoFile(
      "src/features/workspace/components/applications-view.tsx"
    );
    const emptyIdx = apps.indexOf("No applications tracked yet");
    const stripIdx = apps.indexOf("Editorial summary strip");
    expect(emptyIdx).toBeGreaterThan(-1);
    expect(stripIdx).toBeGreaterThan(emptyIdx);
  });
});
