"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, UserPlus } from "lucide-react";
import {
  getHomeHref,
  getNavigationItems,
  isNavItemActive,
  type NavCapabilities,
} from "@/config/navigation";
import { NavigationItem } from "@/components/layout/navigation-item";

interface DesktopSidebarProps {
  capabilities: NavCapabilities;
}

export function DesktopSidebar({ capabilities }: DesktopSidebarProps) {
  const pathname = usePathname();
  const items = getNavigationItems(capabilities);

  const primaryItems = items.filter((item) => item.section === "primary");
  const exploreItems = items.filter((item) => item.section === "explore");
  const workspaceItems = items.filter((item) => item.section === "workspace");
  const adminItems = items.filter((item) => item.section === "admin");

  const homeHref = getHomeHref(capabilities);
  const loginHref =
    pathname && pathname !== "/login"
      ? `/login?callbackUrl=${encodeURIComponent(pathname)}`
      : "/login";

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-card md:flex md:w-[195px] lg:w-[228px]"
    >
      <div className="border-b border-border px-4 py-4">
        <Link
          href={homeHref}
          className="flex flex-col gap-0.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="type-job-title font-bold tracking-tight text-primary">
            ExamAhead
          </span>
          <span className="type-caption text-muted-foreground">
            Gujarat exam companion
          </span>
        </Link>
      </div>

      <nav
        aria-label="Sidebar sections"
        className="flex flex-1 flex-col gap-4 overflow-y-auto px-2.5 py-3"
      >
        <div className="flex flex-col gap-1">
          {primaryItems.map((item) => (
            <NavigationItem
              key={item.id}
              item={item}
              active={isNavItemActive(item, pathname)}
            />
          ))}
        </div>

        {exploreItems.length > 0 ? (
          <div className="flex flex-col gap-1 border-t border-border pt-3">
            <span className="px-3 pb-1 type-caption font-medium text-muted-foreground">
              Explore
            </span>
            {exploreItems.map((item) => (
              <NavigationItem
                key={item.id}
                item={item}
                active={isNavItemActive(item, pathname)}
              />
            ))}
          </div>
        ) : null}

        {workspaceItems.length > 0 ? (
          <div className="flex flex-col gap-1 border-t border-border pt-3">
            <span className="px-3 pb-1 type-caption font-semibold tracking-wide text-muted-foreground">
              MY WORKSPACE
            </span>
            {workspaceItems.map((item) => (
              <NavigationItem
                key={item.id}
                item={item}
                active={isNavItemActive(item, pathname)}
              />
            ))}
          </div>
        ) : null}

        {adminItems.length > 0 ? (
          <div className="flex flex-col gap-1 border-t border-border pt-3">
            <span className="px-3 pb-1 type-caption font-semibold tracking-wide text-muted-foreground">
              ADMIN
            </span>
            {adminItems.map((item) => (
              <NavigationItem
                key={item.id}
                item={item}
                active={isNavItemActive(item, pathname)}
              />
            ))}
          </div>
        ) : null}

        {capabilities.authenticated && !capabilities.onboardingCompleted ? (
          <div className="border-t border-border pt-3">
            <Link
              href="/onboarding"
              className="flex min-h-11 items-center gap-3 rounded-md bg-selected px-3 type-body font-semibold text-selected-foreground transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <UserPlus className="size-[18px] shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">Complete Onboarding</span>
            </Link>
          </div>
        ) : null}
      </nav>

      <div className="border-t border-border p-2.5">
        {capabilities.authenticated ? (
          <Link
            href={capabilities.onboardingCompleted ? "/me/profile" : "/onboarding"}
            className="flex min-h-11 flex-col justify-center rounded-md px-3 py-1.5 transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="truncate type-meta font-semibold text-foreground">
              {capabilities.userName || "Candidate"}
            </span>
            {capabilities.userEmail ? (
              <span className="truncate type-caption text-muted-foreground">
                {capabilities.userEmail}
              </span>
            ) : null}
          </Link>
        ) : (
          <div className="flex flex-col gap-2">
            <Link
              href={loginHref}
              className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 type-body font-medium text-foreground transition-colors hover:bg-hover active:bg-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <LogIn className="size-[18px] shrink-0" aria-hidden="true" />
              <span>Login</span>
            </Link>
            <Link
              href="/register"
              className="flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-3 type-body font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <UserPlus className="size-[18px] shrink-0" aria-hidden="true" />
              <span>Register</span>
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
