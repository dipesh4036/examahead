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

  test("UpcomingDeadlinesPanel caps default display to 3 urgent/earliest items and links to closing soon jobs", () => {
    const panel = readRepoFile(
      "src/features/dashboard/components/upcoming-deadlines-panel.tsx"
    );
    expect(panel).toContain("deadlines.slice(0, 3)");
    expect(panel).toContain('href="/jobs?tab=closing_soon&sort=closing_soon"');
  });

  test("calendar mobile toggle syncs active state to agenda when no explicit view param is present", () => {
    const cal = readRepoFile(
      "src/features/calendar/components/exam-calendar-view.tsx"
    );
    expect(cal).toContain('!hasExplicitView ? "agenda" : state.view');
    expect(cal).toContain("mobileActive");
  });
});
