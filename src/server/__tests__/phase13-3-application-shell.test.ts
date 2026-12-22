import { describe, expect, it } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  getMobileBottomNavItems,
  getNavigationItems,
  GUEST_SHELL_CAPABILITIES,
  isNavItemActive,
  resolveBreadcrumbLabel,
  type NavCapabilities,
} from "@/config/navigation";
import { NavigationItem } from "@/components/layout/navigation-item";

describe("Phase 13.3: Shared Navigation, Security Boundaries & Shell Contracts", () => {
  const onboardedCaps: NavCapabilities = {
    authenticated: true,
    onboardingCompleted: true,
    isAdmin: false,
    userName: "Asha Patel",
    userEmail: "asha@example.com",
    materialsEnabled: false,
  };

  it("exposes only Home (/) to unauthenticated users and hides app/workspace/admin/materials routes", () => {
    const items = getNavigationItems(GUEST_SHELL_CAPABILITIES);
    const ids = items.map((i) => i.id);
    expect(ids).toEqual(["home"]);
    expect(items.find((i) => i.id === "home")?.href).toBe("/");
    expect(ids).not.toContain("jobs");
    expect(ids).not.toContain("saved-jobs");
    expect(ids).not.toContain("applications");
    expect(ids).not.toContain("admin-data-health");
    expect(ids).not.toContain("materials");
  });

  it("exposes full app and MY WORKSPACE navigation for authenticated onboarded users while hiding admin and disabled materials", () => {
    const items = getNavigationItems(onboardedCaps);
    const ids = items.map((i) => i.id);
    expect(ids).toEqual([
      "home",
      "jobs",
      "updates",
      "calendar",
      "study",
      "exams",
      "syllabus",
      "papers",
      "saved-jobs",
      "applications",
      "documents",
      "notifications",
      "profile",
      "settings",
    ]);
    expect(items.find((i) => i.id === "home")?.href).toBe("/dashboard");
    expect(ids).not.toContain("admin-data-health");
    expect(ids).not.toContain("admin-materials");
    expect(ids).not.toContain("materials");
  });

  it("exposes admin routes only to admins and materials routes only when MATERIALS_ENABLED is true", () => {
    const adminCaps: NavCapabilities = {
      authenticated: true,
      onboardingCompleted: true,
      isAdmin: true,
      userName: "Admin",
      userEmail: "admin@example.com",
      materialsEnabled: true,
    };
    const ids = getNavigationItems(adminCaps).map((i) => i.id);
    expect(ids).toContain("admin-data-health");
    expect(ids).toContain("admin-materials");
    expect(ids).toContain("materials");
  });

  it("computes active state and breadcrumbs accurately without /exams vs /exams/calendar collision", () => {
    const items = getNavigationItems(onboardedCaps);
    const examsItem = items.find((i) => i.id === "exams")!;
    const calItem = items.find((i) => i.id === "calendar")!;

    expect(isNavItemActive(examsItem, "/exams/calendar")).toBe(false);
    expect(isNavItemActive(calItem, "/exams/calendar")).toBe(true);
    expect(isNavItemActive(examsItem, "/exams/gpsc-class-1-2")).toBe(true);
    expect(resolveBreadcrumbLabel("/exams/calendar")).toBe("Calendar");
    expect(resolveBreadcrumbLabel("/jobs/gpsc-ae-2026")).toBe("Job Details");
  });

  it("returns only home for guest mobile bottom nav, preserves 4 items when authenticated, and renders aria-current=page on active item", () => {
    const guestBottom = getMobileBottomNavItems(GUEST_SHELL_CAPABILITIES);
    expect(guestBottom.map((i) => i.id)).toEqual(["home"]);

    const authBottom = getMobileBottomNavItems(onboardedCaps);
    expect(authBottom.map((i) => i.id)).toEqual(["home", "jobs", "updates", "calendar"]);

    const jobsItem = authBottom.find((i) => i.id === "jobs")!;
    const activeHtml = renderToStaticMarkup(
      createElement(NavigationItem, { item: jobsItem, active: true })
    );
    expect(activeHtml).toContain('aria-current="page"');
    expect(activeHtml).toContain("bg-selected");
  });
});
