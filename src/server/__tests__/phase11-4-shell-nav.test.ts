import { describe, expect, it } from "bun:test";
import {
  getMobilePrimaryNavItems,
  getQuickSearchLinks,
  getVisibleNavItems,
  isNavSubItemActive,
} from "@/config/navigation";
import { NOTIFICATION_CATEGORY_META } from "@/config/notifications";

describe("Phase 11.4 application shell, capabilities & URL-driven navigation", () => {
  it("distinguishes guest, incomplete onboarding, onboarded user, and admin nav items", () => {
    const guest = getVisibleNavItems({ authenticated: false });
    expect(guest.every((i) => i.group === "discover" || i.group === "prepare")).toBe(true);

    const incomplete = getVisibleNavItems({
      authenticated: true,
      onboardingCompleted: false,
      isAdmin: false,
    });
    expect(incomplete.some((i) => i.id === "my-applications")).toBe(false);
    expect(incomplete.some((i) => i.id === "overview")).toBe(false);

    const onboarded = getVisibleNavItems({
      authenticated: true,
      onboardingCompleted: true,
      isAdmin: false,
    });
    expect(onboarded.some((i) => i.id === "overview")).toBe(true);
    expect(onboarded.some((i) => i.id === "my-applications")).toBe(true);
    expect(onboarded.some((i) => i.id === "admin-data-health")).toBe(false);

    const admin = getVisibleNavItems({
      authenticated: true,
      onboardingCompleted: true,
      isAdmin: true,
    });
    expect(admin.some((i) => i.id === "admin-data-health")).toBe(true);
  });

  it("caps mobile primary bottom items at 4 (+ More = 5) per capability state", () => {
    const guestMobile = getMobilePrimaryNavItems({
      authenticated: false,
      onboardingCompleted: false,
    });
    expect(guestMobile.map((i) => i.id)).toEqual([
      "discover-jobs",
      "latest-updates",
      "exam-calendar",
      "preparation",
    ]);

    const userMobile = getMobilePrimaryNavItems({
      authenticated: true,
      onboardingCompleted: true,
    });
    expect(userMobile.map((i) => i.id)).toEqual([
      "overview",
      "discover-jobs",
      "exam-calendar",
      "preparation",
    ]);
  });

  it("derives active submenu item strictly from URL authority parameter", () => {
    const subItems = [
      { id: "jobs-all", label: "All Recruitment", labelGu: "બધી ભરતી", href: "/jobs" },
      { id: "jobs-gpsc", label: "GPSC", labelGu: "GPSC", href: "/jobs?authority=GPSC", authorityParam: "GPSC" },
    ];
    const allSub = subItems[0];
    const gpscSub = subItems[1];

    expect(isNavSubItemActive(allSub, "/jobs", null)).toBe(true);
    expect(isNavSubItemActive(gpscSub, "/jobs", null)).toBe(false);
    expect(isNavSubItemActive(allSub, "/jobs", "GPSC")).toBe(false);
    expect(isNavSubItemActive(gpscSub, "/jobs", "GPSC")).toBe(true);
    expect(isNavSubItemActive(gpscSub, "/updates", "GPSC")).toBe(false);
  });

  it("filters Cmd+K quick search links strictly by session capability", () => {
    const guestLinks = getQuickSearchLinks({
      authenticated: false,
      onboardingCompleted: false,
      isAdmin: false,
      query: "clerk",
      locale: "en",
    });
    expect(guestLinks.some((l) => l.href.startsWith("/me/"))).toBe(false);
    expect(guestLinks.some((l) => l.href.startsWith("/admin/"))).toBe(false);
    expect(guestLinks[0].href).toBe("/jobs?q=clerk");

    const adminLinks = getQuickSearchLinks({
      authenticated: true,
      onboardingCompleted: true,
      isAdmin: true,
      query: "",
      locale: "gu",
    });
    expect(adminLinks.some((l) => l.href === "/me/applications")).toBe(true);
    expect(adminLinks.some((l) => l.href === "/admin/data-health")).toBe(true);
  });

  it("provides localized EN/GU labels for all notification categories", () => {
    expect(Object.keys(NOTIFICATION_CATEGORY_META)).toHaveLength(9);
    for (const meta of Object.values(NOTIFICATION_CATEGORY_META)) {
      expect(meta.label.length).toBeGreaterThan(2);
      expect(meta.labelGu.length).toBeGreaterThan(2);
    }
  });
});
