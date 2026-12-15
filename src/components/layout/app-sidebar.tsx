"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
  UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ExamAheadLogo } from "@/components/brand/logo";
import { useShellCapabilities } from "@/components/layout/shell-capabilities-context";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  getVisibleNavItems,
  isNavItemActive,
  isNavSubItemActive,
  NAV_GROUPS,
  type NavGroupId,
  type SidebarNavItem,
} from "@/config/navigation";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";

export function AppSidebar() {
  const { locale, sidebarCollapsed, setSidebarCollapsed, profile } =
    useDashboard();
  const caps = useShellCapabilities();

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentAuthority = searchParams.get("authority");
  const isJobsRoute = pathname.startsWith("/jobs");

  const [manualSubmenu, setManualSubmenu] = React.useState<
    Record<string, boolean>
  >({});

  const visibleItems = React.useMemo(
    () =>
      getVisibleNavItems({
        authenticated: caps.authenticated,
        onboardingCompleted: caps.onboardingCompleted,
        isAdmin: caps.isAdmin,
      }),
    [caps.authenticated, caps.onboardingCompleted, caps.isAdmin]
  );

  const groupedSections: NavGroupId[] = caps.authenticated
    ? caps.onboardingCompleted
      ? caps.isAdmin
        ? ["discover", "prepare", "workspace", "account", "admin"]
        : ["discover", "prepare", "workspace", "account"]
      : ["discover", "prepare"]
    : ["discover", "prepare"];

  const fullPath = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;
  const loginHref = `/login?callbackUrl=${encodeURIComponent(fullPath)}`;

  const displayName = caps.userName ?? profile.name ?? "";
  const displayEmail = caps.userEmail ?? "";

  const renderNavItem = (item: SidebarNavItem) => {
    const Icon = item.icon;
    const label = locale === "gu" ? item.labelGu : item.label;
    const isActive = isNavItemActive(item, pathname);
    const hasChildren = Boolean(item.children && item.children.length > 0);
    const isExpanded =
      item.id === "discover-jobs"
        ? manualSubmenu[item.id] ?? isJobsRoute
        : Boolean(manualSubmenu[item.id]);

    const linkContent = (
      <div className="flex items-center gap-1">
        <Link
          href={item.href}
          aria-current={isActive ? "page" : undefined}
          aria-label={label}
          className={cn(
            "flex min-h-9 flex-1 items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring md:justify-center md:px-0",
            !sidebarCollapsed && "lg:justify-start lg:px-2.5",
            isActive
              ? "bg-selected font-semibold text-selected-foreground"
              : "text-sidebar-foreground hover:bg-hover"
          )}
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          <span
            className={cn(
              "truncate md:hidden",
              !sidebarCollapsed && "lg:inline"
            )}
          >
            {label}
          </span>
        </Link>

        {!sidebarCollapsed && hasChildren ? (
          <button
            type="button"
            onClick={() =>
              setManualSubmenu((prev) => ({
                ...prev,
                [item.id]: !isExpanded,
              }))
            }
            aria-label={`Toggle ${label} submenu`}
            aria-expanded={isExpanded}
            className="hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring lg:inline-flex"
          >
            <ChevronDown
              className={cn(
                "size-4 transition-transform duration-150 motion-reduce:transition-none",
                isExpanded && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>
        ) : null}
      </div>
    );

    return (
      <div key={item.id} className="flex flex-col gap-0.5">
        {sidebarCollapsed ? (
          <Tooltip>
            <TooltipTrigger render={linkContent} />
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        ) : (
          linkContent
        )}

        {!sidebarCollapsed && hasChildren && isExpanded ? (
          <div className="ml-4 hidden flex-col gap-0.5 border-l border-sidebar-border pl-2.5 lg:flex">
            {item.children?.map((sub) => {
              const subLabel = locale === "gu" ? sub.labelGu : sub.label;
              const subActive = isNavSubItemActive(
                sub,
                pathname,
                currentAuthority
              );
              return (
                <Link
                  key={sub.id}
                  href={sub.href}
                  aria-current={subActive ? "page" : undefined}
                  className={cn(
                    "flex min-h-8 items-center rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                    subActive
                      ? "bg-selected font-semibold text-selected-foreground"
                      : "text-muted-foreground hover:bg-hover hover:text-foreground"
                  )}
                >
                  <span className="truncate">{subLabel}</span>
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={cn(
        "hidden md:flex md:w-16 md:shrink-0 md:flex-col md:border-r md:border-sidebar-border md:bg-sidebar",
        sidebarCollapsed ? "lg:w-16" : "lg:w-60"
      )}
    >
      {/* Top logo & collapse toggle (collapse control shown at lg+) */}
      <div
        className={cn(
          "flex h-14 shrink-0 items-center justify-center border-b border-sidebar-border px-2 md:h-16",
          !sidebarCollapsed && "lg:justify-between lg:px-4"
        )}
      >
        <Link
          href={caps.authenticated && caps.onboardingCompleted ? "/dashboard" : "/jobs"}
          aria-label="ExamAhead home"
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <ExamAheadLogo collapsed={sidebarCollapsed} className="md:[&>span:last-child]:hidden lg:[&>span:last-child]:inline" />
        </Link>
        {!sidebarCollapsed ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            aria-expanded={true}
            className="hidden lg:inline-flex"
          >
            <PanelLeftClose className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      {sidebarCollapsed ? (
        <div className="hidden justify-center border-b border-sidebar-border py-2 lg:flex">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            aria-expanded={false}
          >
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      {/* Navigation groups */}
      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto p-2.5">
        {groupedSections.map((groupId, idx) => {
          const items = visibleItems.filter((i) => i.group === groupId);
          if (items.length === 0) return null;
          const groupMeta = NAV_GROUPS[groupId];
          return (
            <div
              key={groupId}
              className={cn(idx > 0 && "border-t border-sidebar-border pt-3")}
            >
              {!sidebarCollapsed ? (
                <p className="mb-1.5 hidden px-2.5 text-xs font-medium text-muted-foreground lg:block">
                  {locale === "gu" ? groupMeta.labelGu : groupMeta.label}
                </p>
              ) : null}
              <div className="flex flex-col gap-1">
                {items.map(renderNavItem)}
              </div>
            </div>
          );
        })}

        {caps.authenticated && !caps.onboardingCompleted ? (
          <div className="border-t border-sidebar-border pt-3">
            <Link
              href="/onboarding"
              className={cn(
                "flex min-h-9 items-center gap-2.5 rounded-md bg-accent px-2.5 py-1.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring md:justify-center md:px-0",
                !sidebarCollapsed && "lg:justify-start lg:px-2.5"
              )}
            >
              <UserPlus className="size-4 shrink-0" aria-hidden="true" />
              <span
                className={cn(
                  "truncate md:hidden",
                  !sidebarCollapsed && "lg:inline"
                )}
              >
                {locale === "gu" ? "ઓનબોર્ડિંગ પૂર્ણ કરો" : "Complete Onboarding"}
              </span>
            </Link>
          </div>
        ) : null}
      </nav>

      {/* Footer: Verified User or Sign In CTA */}
      <div className="border-t border-sidebar-border p-2.5">
        {caps.authenticated ? (
          <Link
            href={caps.onboardingCompleted ? "/me/profile" : "/onboarding"}
            aria-label={sidebarCollapsed ? displayName || "Profile" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-md p-1.5 transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring md:justify-center",
              !sidebarCollapsed && "lg:justify-start"
            )}
          >
            <div
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground"
            >
              {displayName
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase() || "EA"}
            </div>
            {!sidebarCollapsed ? (
              <div className="hidden min-w-0 flex-col lg:flex">
                <span className="truncate text-xs font-semibold text-sidebar-foreground">
                  {displayName || "Aspirant"}
                </span>
                {displayEmail ? (
                  <span className="truncate text-[11px] text-muted-foreground">
                    {displayEmail}
                  </span>
                ) : null}
              </div>
            ) : null}
          </Link>
        ) : (
          <Link
            href={loginHref}
            aria-label={locale === "gu" ? "સાઇન ઇન" : "Sign in"}
            className={cn(
              "flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring md:px-0",
              !sidebarCollapsed && "lg:px-3"
            )}
          >
            <LogIn className="size-4 shrink-0" aria-hidden="true" />
            <span
              className={cn(
                "truncate md:hidden",
                !sidebarCollapsed && "lg:inline"
              )}
            >
              {locale === "gu" ? "સાઇન ઇન કરો" : "Sign in"}
            </span>
          </Link>
        )}
      </div>
    </aside>
  );
}
