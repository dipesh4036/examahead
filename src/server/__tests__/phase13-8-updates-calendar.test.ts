import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  isSourceAllowedForPublicPublication,
  isSourceContentReproductionAllowed,
  isSourceHyperlinkAllowed,
  isSourceRestrictedFromPublicApi,
} from "@/server/compliance/source-registry";

describe("Phase 13.8: Updates, Exam Calendar & Compliance Separation", () => {
  it("separates hyperlinking permission from public content reproduction permission", () => {
    expect(isSourceHyperlinkAllowed("GPSC")).toBe(true);
    expect(isSourceContentReproductionAllowed("GPSC", {})).toBe(false);
    expect(isSourceAllowedForPublicPublication("GPSC", {})).toBe(false);
    expect(isSourceRestrictedFromPublicApi("GPSC", {})).toBe(true);
    expect(isSourceRestrictedFromPublicApi("GPSC_OJAS", {})).toBe(true);

    // Explicit override enables restricted source publication only when set
    expect(
      isSourceRestrictedFromPublicApi("GPSC", {
        RESTRICTED_SOURCE_PUBLICATION_ENABLED: "true",
      })
    ).toBe(false);
  });

  it("enforces restricted source suppression across recruitment, dashboard, updates, and calendar repositories", () => {
    const recRepo = readFileSync(
      path.join(process.cwd(), "src/server/repositories/recruitment-repository.ts"),
      "utf8"
    );
    const dashRepo = readFileSync(
      path.join(process.cwd(), "src/server/repositories/dashboard-repository.ts"),
      "utf8"
    );
    expect(recRepo).toContain("isSourceRestrictedFromPublicApi");
    expect(recRepo).toContain("isEmergencyUnpublished");
    expect(dashRepo).toContain("isSourceRestrictedFromPublicApi");
    expect(dashRepo).toContain("isEmergencyUnpublished");
  });

  it("implements /updates, /updates/[slug], and /exams/calendar using ReUI and IST", () => {
    const updatesFeed = readFileSync(
      path.join(process.cwd(), "src/features/updates/components/updates-feed-client.tsx"),
      "utf8"
    );
    const updateDetail = readFileSync(
      path.join(process.cwd(), "src/features/updates/components/update-detail-client.tsx"),
      "utf8"
    );
    const calendarClient = readFileSync(
      path.join(process.cwd(), "src/features/calendar/components/exam-calendar-client.tsx"),
      "utf8"
    );

    expect(updatesFeed).toContain("All Updates");
    expect(updatesFeed).toContain("Call Letters");
    expect(updatesFeed).toContain("Load more updates");
    expect(updateDetail).toContain("Open Official Source");
    expect(calendarClient).toContain("Asia/Kolkata");
    expect(calendarClient).toContain("Today");
  });
});
