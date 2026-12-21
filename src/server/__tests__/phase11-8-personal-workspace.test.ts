import { describe, expect, mock, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { APPLICATION_STAGE_META } from "@/config/applications";
import { NOTIFICATION_CATEGORY_META } from "@/config/notifications";
import { profileUpdateSchema } from "@/features/onboarding/schema";

mock.module("server-only", () => ({}));

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(process.cwd(), relPath), "utf8");
}

describe("Phase 11.8: Personal Workspace Contracts & Scoping", () => {
  test("APPLICATION_STAGE_META covers all 11 application stages", () => {
    const expectedStages = [
      "interested",
      "applied",
      "fee_paid",
      "admit_card_available",
      "exam_upcoming",
      "exam_completed",
      "awaiting_result",
      "doc_verification",
      "selected",
      "not_selected",
      "withdrawn",
    ];
    expect(Object.keys(APPLICATION_STAGE_META).sort()).toEqual(
      expectedStages.sort()
    );
    for (const key of expectedStages) {
      const meta =
        APPLICATION_STAGE_META[key as keyof typeof APPLICATION_STAGE_META];
      expect(meta.label.length).toBeGreaterThan(0);
      expect(meta.labelGu.length).toBeGreaterThan(0);
    }
  });

  test("NOTIFICATION_CATEGORY_META covers all 9 notification categories", () => {
    const expected = [
      "new_eligible",
      "app_deadline",
      "fee_deadline",
      "exam_schedule",
      "admit_card",
      "result",
      "corrigendum",
      "exam_postponed",
      "doc_verification",
    ];
    expect(Object.keys(NOTIFICATION_CATEGORY_META).sort()).toEqual(
      expected.sort()
    );
  });

  test("user-scoped loaders return empty cleanly when userId is empty", async () => {
    const { listUserApplicationResources, listUserSavedResources } = await import(
      "@/server/repositories/recruitment-repository"
    );
    const apps = await listUserApplicationResources("");
    expect(apps).toEqual({ jobs: [], examHubs: [] });

    const saved = await listUserSavedResources("");
    expect(saved).toEqual({
      jobs: [],
      examHubs: [],
      updates: [],
      syllabi: [],
      papers: [],
    });
  });

  test("profileUpdateSchema validates valid payload and rejects too-short names", () => {
    const valid = profileUpdateSchema.safeParse({
      fullName: "Aarav Patel",
      dateOfBirth: "1999-05-14",
      gender: "male",
      reservationCategory: "General",
      gujaratDomicile: true,
      computerQualification: "CCC+",
      languages: "Gujarati, English, Hindi",
      educations: [
        {
          id: "q-1",
          level: "Graduate",
          degree: "B.Com",
          specialization: "Accounting",
          passingYear: "2021",
        },
      ],
      workExperiences: [],
      certifications: [],
      preferredAuthorities: ["GPSC", "GSSSB"],
      examCategories: ["Class 3"],
      jobClasses: ["3"],
      preferredLocations: ["Ahmedabad"],
    });
    expect(valid.success).toBe(true);

    const invalid = profileUpdateSchema.safeParse({
      fullName: "A",
      dateOfBirth: "1999-05-14",
      gender: "male",
      reservationCategory: "General",
      gujaratDomicile: true,
      educations: [],
    });
    expect(invalid.success).toBe(false);
  });
});

describe("Phase 11.8: Workspace Loader & Production Hygiene Guards", () => {
  test("/me/applications and /me/saved remain auth-protected and free of capped public list loaders", () => {
    const appsPage = readRepoFile("src/app/(workspace)/me/applications/page.tsx");
    expect(appsPage).toContain("requireOnboardedUser");
    expect(appsPage).not.toContain("listFrontendRecruitments");
    expect(appsPage).not.toContain("listFrontendExamHubs");

    const savedPage = readRepoFile("src/app/(workspace)/me/saved/page.tsx");
    expect(savedPage).toContain("requireOnboardedUser");
    expect(savedPage).not.toContain("listFrontendRecruitments");
    expect(savedPage).not.toContain("listFrontendQuestionPapers");

    const repoSrc = readRepoFile("src/server/repositories/recruitment-repository.ts");
    expect(repoSrc).toContain("listUserApplicationResources");
    expect(repoSrc).toContain("listUserSavedResources");
  });

  test("workspace pages do not import mock-workspace or expose demo-data copy", () => {
    for (const page of [
      "src/app/(workspace)/me/applications/page.tsx",
      "src/app/(workspace)/me/notifications/page.tsx",
      "src/app/(workspace)/me/documents/page.tsx",
      "src/app/(workspace)/me/profile/page.tsx",
      "src/app/(workspace)/settings/page.tsx",
    ]) {
      const src = readRepoFile(page);
      expect(src).toContain("requireOnboardedUser");
      expect(src).not.toContain("mock-workspace");
      expect(src).not.toContain("Reset Demo Data");
      expect(src).not.toContain("demo data");
    }
  });

  test("notifications API supports unread boolean toggle and DAL enforces user scoping", () => {
    const notifApi = readRepoFile("src/app/api/workspace/notifications/route.ts");
    expect(notifApi).toContain("unread: z.boolean().optional()");
    expect(notifApi).toContain("parsed.data.unread ?? false");

    const dalSrc = readRepoFile("src/lib/dal.ts");
    expect(dalSrc).toContain("requireOnboardedUser");
    expect(dalSrc).toContain("getOptionalSessionUser");
  });
});
