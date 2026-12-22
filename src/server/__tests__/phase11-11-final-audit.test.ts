import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(process.cwd(), relPath), "utf8");
}

describe("Phase 11.11: Final Design, Admin Evidence & Dashboard Contracts", () => {
  test("admin data-health requires corroborated field-level evidence transactionally, conditional updatedAt concurrency, and persists _adminReview", () => {
    const adminApi = readRepoFile("src/app/api/admin/data-health/route.ts");
    expect(adminApi).toContain("expectedUpdatedAt");
    expect(adminApi).toContain("hasQualityFieldEvidence");
    expect(adminApi).toContain("prisma.$transaction");
    expect(adminApi).toContain("_adminReview");
    expect(adminApi).toContain("tx.recruitment.updateMany");
    expect(adminApi).toContain("updated.count === 0");
    expect(adminApi).toContain("status: 409");
  });

  test("workspace-api handles string or array languages and uses Promise.allSettled", () => {
    const api = readRepoFile(
      "src/features/dashboard/context/workspace-api.ts"
    );
    expect(api).toContain("Array.isArray(data.profile.languages)");
    expect(api).toContain("Promise.allSettled");
  });

  test("dashboard route is protected and free of legacy dashboard components", () => {
    const dashPage = readRepoFile("src/app/(workspace)/dashboard/page.tsx");
    expect(dashPage).toContain("requireOnboardedUser");
    expect(dashPage).not.toContain("upcoming-deadlines-panel");
    expect(dashPage).not.toContain("dashboard-view");
  });

  test("calendar route uses Phase 13.8 ExamCalendarClient and is free of legacy calendar view imports", () => {
    const calPage = readRepoFile("src/app/(public)/exams/calendar/page.tsx");
    expect(calPage).toContain("ExamCalendarClient");
    expect(calPage).not.toContain("exam-calendar-view");
  });
});
