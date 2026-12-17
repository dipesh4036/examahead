import { describe, expect, it } from "bun:test";
import {
  getDesktopPrimaryNavItems,
  getMobilePrimaryNavItems,
  getQuickSearchLinks,
  getVisibleNavItems,
  isNavItemActive,
  NAV_GROUPS,
  resolveBreadcrumbLabel,
} from "@/config/navigation";

describe("Phase 12.2.3 student-first navigation & shell contracts", () => {
  it("orders desktop primary items as Home, Jobs, Updates, Calendar, Study for onboarded users", () => {
    const onboarded = getDesktopPrimaryNavItems({
      authenticated: true,
      onboardingCompleted: true,
    });
    expect(onboarded.map((i) => ({ id: i.id, label: i.label, href: i.href }))).toEqual([
      { id: "overview", label: "Home", href: "/dashboard" },
      { id: "discover-jobs", label: "Jobs", href: "/jobs" },
      { id: "latest-updates", label: "Updates", href: "/updates" },
      { id: "exam-calendar", label: "Calendar", href: "/exams/calendar" },
      { id: "preparation", label: "Study", href: "/preparation" },
    ]);

    const guest = getDesktopPrimaryNavItems({
      authenticated: false,
      onboardingCompleted: false,
    });
    expect(guest.map((i) => i.id)).toEqual([
      "discover-jobs",
      "latest-updates",
      "exam-calendar",
      "preparation",
    ]);
  });

  it("orders mobile bottom bar as Home, Jobs, Calendar, Study (+More) for onboarded and Jobs, Updates, Calendar, Study (+More) for guests", () => {
    const onboarded = getMobilePrimaryNavItems({
      authenticated: true,
      onboardingCompleted: true,
    });
    expect(onboarded.map((i) => i.id)).toEqual([
      "overview",
      "discover-jobs",
      "exam-calendar",
      "preparation",
    ]);

    const guest = getMobilePrimaryNavItems({
      authenticated: false,
      onboardingCompleted: false,
    });
    expect(guest.map((i) => i.id)).toEqual([
      "discover-jobs",
      "latest-updates",
      "exam-calendar",
      "preparation",
    ]);

    const incomplete = getMobilePrimaryNavItems({
      authenticated: true,
      onboardingCompleted: false,
    });
    expect(incomplete.map((i) => i.id)).toEqual([
      "discover-jobs",
      "latest-updates",
      "exam-calendar",
      "preparation",
    ]);
  });

  it("uses student-first My activity group label in EN and GU", () => {
    expect(NAV_GROUPS.workspace.label).toBe("My activity");
    expect(NAV_GROUPS.workspace.labelGu).toBe("મારી પ્રવૃત્તિ");
  });

  it("matches active routes cleanly including trailing slashes and /exams/calendar vs /exams", () => {
    const all = getVisibleNavItems({
      authenticated: true,
      onboardingCompleted: true,
      isAdmin: true,
    });
    const byId = (id: string) => all.find((i) => i.id === id)!;

    expect(isNavItemActive(byId("overview"), "/dashboard/")).toBe(true);
    expect(isNavItemActive(byId("overview"), "/jobs")).toBe(false);
    expect(isNavItemActive(byId("discover-jobs"), "/jobs/")).toBe(true);
    expect(isNavItemActive(byId("discover-jobs"), "/jobs/gpsc-123")).toBe(true);
    expect(isNavItemActive(byId("latest-updates"), "/updates/some-slug/")).toBe(true);
    expect(isNavItemActive(byId("exam-calendar"), "/exams/calendar/")).toBe(true);
    expect(isNavItemActive(byId("exams"), "/exams/calendar")).toBe(false);
    expect(isNavItemActive(byId("exams"), "/exams/gpsc-class-1-2")).toBe(true);
    expect(isNavItemActive(byId("preparation"), "/preparation/")).toBe(true);
    expect(isNavItemActive(byId("preparation"), "/preparation/syllabus")).toBe(true);
  });

  it("enforces role boundaries and honest search labels", () => {
    const guest = getVisibleNavItems({ authenticated: false });
    expect(guest.some((i) => i.id === "admin-data-health")).toBe(false);
    expect(guest.some((i) => i.href.startsWith("/me/"))).toBe(false);

    const search = getQuickSearchLinks({
      authenticated: false,
      query: "talati",
      locale: "en",
    });
    expect(search[0].href).toBe("/jobs?q=talati");
    expect(resolveBreadcrumbLabel("/dashboard", "en")).toBe("Home");
    expect(resolveBreadcrumbLabel("/dashboard", "gu")).toBe("હોમ");
  });
});
