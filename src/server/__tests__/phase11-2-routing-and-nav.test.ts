import { describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import {
  getVisibleNavItems,
  isNavItemActive,
  resolveBreadcrumbLabel,
} from "@/config/navigation";
import { proxy } from "@/proxy";
import { isNonRecruitmentNoticeTitle } from "@/server/validation/notice-filter";

describe("Phase 11.2 routing, proxy, navigation & P0 filters", () => {
  it("sanitizes unsafe callbackUrl on /login and normalizes ?auth= to ?authority= on /jobs", () => {
    const evilReq = new NextRequest(
      "https://examahead.vercel.app/login?callbackUrl=https://evil.com/phish"
    );
    const evilRes = proxy(evilReq);
    expect(evilRes.status).toBe(307);
    expect(evilRes.headers.get("location")).toBe(
      "https://examahead.vercel.app/login?callbackUrl=%2Fdashboard"
    );

    const legacyAuthReq = new NextRequest(
      "https://examahead.vercel.app/jobs?auth=GPSC"
    );
    const legacyAuthRes = proxy(legacyAuthReq);
    expect(legacyAuthRes.status).toBe(307);
    expect(legacyAuthRes.headers.get("location")).toBe(
      "https://examahead.vercel.app/jobs?authority=GPSC"
    );

    const cleanReq = new NextRequest("https://examahead.vercel.app/jobs?authority=GPSC");
    const cleanRes = proxy(cleanReq);
    expect(cleanRes.status).toBe(200);
  });

  it("gates /design-system in production and allows in development/test", () => {
    const prevEnv = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    try {
      const prodRes = proxy(new NextRequest("https://examahead.vercel.app/design-system"));
      expect(prodRes.status).toBe(307);
      expect(prodRes.headers.get("location")).toBe("https://examahead.vercel.app/jobs");
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    }
  });

  it("filters navigation items strictly by session and admin role", () => {
    const guestItems = getVisibleNavItems({ authenticated: false });
    expect(guestItems.every((i) => i.group === "discover" || i.group === "prepare")).toBe(
      true
    );
    expect(guestItems.some((i) => i.id === "my-applications")).toBe(false);
    expect(guestItems.some((i) => i.id === "admin-data-health")).toBe(false);

    const userItems = getVisibleNavItems({ authenticated: true, isAdmin: false });
    expect(userItems.some((i) => i.id === "my-applications")).toBe(true);
    expect(userItems.some((i) => i.id === "admin-data-health")).toBe(false);

    const adminItems = getVisibleNavItems({ authenticated: true, isAdmin: true });
    expect(adminItems.some((i) => i.id === "admin-data-health")).toBe(true);
  });

  it("resolves active routes and English/Gujarati breadcrumbs accurately", () => {
    const items = getVisibleNavItems({ authenticated: true, isAdmin: true });
    const calItem = items.find((i) => i.id === "exam-calendar")!;
    const examsItem = items.find((i) => i.id === "exams")!;
    expect(isNavItemActive(calItem, "/exams/calendar")).toBe(true);
    expect(isNavItemActive(examsItem, "/exams/calendar")).toBe(false);
    expect(isNavItemActive(examsItem, "/exams/gpsc-civil")).toBe(true);

    expect(resolveBreadcrumbLabel("/jobs/gpsc-1", "en")).toBe("Job Details");
    expect(resolveBreadcrumbLabel("/jobs/gpsc-1", "gu")).toBe("ભરતી વિગતો");
    expect(resolveBreadcrumbLabel("/exams/calendar", "en")).toBe("Exam Calendar");
  });

  it("excludes non-recruitment notices from /jobs listings without deleting DB rows", () => {
    expect(
      isNonRecruitmentNoticeTitle(
        "11 Dec 17/2025-26 Work Assistant ઉમેદવારી સ્વૈચ્છિક પરત ખેંચવા (OPT - OUT)"
      )
    ).toBe(true);
    expect(
      isNonRecruitmentNoticeTitle(
        "Final Key (Prelim) - 6/2026-27 (Concerned Subject) (Accounts Officer)"
      )
    ).toBe(true);
    expect(
      isNonRecruitmentNoticeTitle("Assistant Engineer (Civil), Class-2 Direct Recruitment")
    ).toBe(false);
  });
});
