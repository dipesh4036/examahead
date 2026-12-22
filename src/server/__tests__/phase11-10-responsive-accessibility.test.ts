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
  test("auth-error and homepage expose semantic <main> landmarks without legacy CSS", () => {
    const authErr = readRepoFile("src/app/(auth)/auth/error/page.tsx");
    expect(authErr).toContain("<main>");

    const home = readRepoFile("src/app/page.tsx");
    expect(home).toContain("HomeOverviewDashboard");
    expect(home).toContain("ServerApplicationShell");
  });

  test("calendar uses Phase 13.8 ExamCalendarClient and applications route uses clean unstyled placeholder", () => {
    const cal = readRepoFile("src/app/(public)/exams/calendar/page.tsx");
    expect(cal).toContain("ExamCalendarClient");
    expect(cal).not.toContain("exam-calendar-view");

    const apps = readRepoFile("src/app/(workspace)/me/applications/page.tsx");
    expect(apps).toContain("requireOnboardedUser");
    expect(apps).toContain("ApplicationsTrackerClient");
  });
});
