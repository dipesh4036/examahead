"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { ExamAheadLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DASHBOARD_NAV_ITEMS, type SidebarNavItem } from "@/config/navigation";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";

export function AppSidebar() {
  const {
    locale,
    sidebarCollapsed,
    setSidebarCollapsed,
    activeNavId,
    setActiveNavId,
    setDepartmentFilter,
    setSavedOnly,
    profile,
  } = useDashboard();

  const pathname = usePathname();
  const { data: session } = useSession();
  const displayName = session?.user?.name ?? profile.name;
  const displaySub = session?.user?.email ?? `${profile.qualifications[0]?.degree ?? "Aspirant"} · ${profile.category}`;
  const [openSubmenus, setOpenSubmenus] = React.useState<Record<string, boolean>>({
    "discover-jobs": true,
  });

  const toggleSubmenu = (id: string) => {
    setOpenSubmenus((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleNavigate = (item: SidebarNavItem) => {
    setActiveNavId(item.id);
    if (item.id === "saved-jobs") {
      setSavedOnly(true);
    } else if (item.id === "discover-jobs") {
      setSavedOnly(false);
    }
    if (item.href.startsWith("#")) {
      const target = document.querySelector(item.href);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const primaryItems = DASHBOARD_NAV_ITEMS.filter((i) => i.group === "primary");
  const workspaceItems = DASHBOARD_NAV_ITEMS.filter((i) => i.group === "workspace");
  const supportItems = DASHBOARD_NAV_ITEMS.filter((i) => i.group === "support");

  const renderNavItem = (item: SidebarNavItem) => {
    const Icon = item.icon;
    const label = locale === "gu" ? item.labelGu : item.label;
    const isRouteMatch =
      (item.id === "overview" && pathname === "/dashboard") ||
      (item.id === "discover-jobs" && pathname.startsWith("/jobs")) ||
      (item.id === "latest-updates" && pathname.startsWith("/updates")) ||
      (item.id === "exams" && pathname.startsWith("/exams")) ||
      (item.id === "preparation" && pathname.startsWith("/preparation")) ||
      (item.id === "my-applications" && pathname === "/me/applications") ||
      (item.id === "saved-jobs" && pathname === "/me/saved") ||
      (item.id === "notifications" && pathname === "/me/notifications") ||
      (item.id === "settings" && pathname === "/settings");
    const isActive = isRouteMatch || activeNavId === item.id;
    const hasChildren = Boolean(item.children && item.children.length > 0);
    const isExpanded = Boolean(openSubmenus[item.id]);

    const resolvedHref = item.href.startsWith("#")
      ? pathname === "/dashboard"
        ? item.href
        : `/dashboard${item.href}`
      : item.href;

    const linkContent = (
      <div className="flex items-center gap-1">
        <Link
          href={resolvedHref}
          onClick={(e) => {
            if (item.href.startsWith("#") && pathname === "/dashboard") {
              e.preventDefault();
            }
            handleNavigate(item);
          }}
          aria-current={isActive ? "page" : undefined}
          aria-label={sidebarCollapsed ? label : undefined}
          className={cn(
            "flex min-h-9 flex-1 items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            sidebarCollapsed && "justify-center px-0",
            isActive
              ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
              : "text-sidebar-foreground hover:bg-background/60"
          )}
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          {!sidebarCollapsed ? <span className="truncate">{label}</span> : null}
        </Link>

        {!sidebarCollapsed && hasChildren ? (
          <button
            type="button"
            onClick={() => toggleSubmenu(item.id)}
            aria-label={`Toggle ${label} submenu`}
            aria-expanded={isExpanded}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            <ChevronDown
              className={cn(
                "size-4 transition-transform duration-150",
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
          <div className="ml-4 flex flex-col gap-0.5 border-l border-sidebar-border pl-2.5">
            {item.children?.map((sub) => {
              const subLabel = locale === "gu" ? sub.labelGu : sub.label;
              const subHref = sub.href.startsWith("#")
                ? pathname === "/dashboard"
                  ? sub.href
                  : `/dashboard${sub.href}`
                : sub.href;
              return (
                <Link
                  key={sub.id}
                  href={subHref}
                  onClick={(e) => {
                    setActiveNavId(item.id);
                    if (sub.departmentFilter) {
                      setSavedOnly(false);
                      setDepartmentFilter(sub.departmentFilter);
                    }
                    if (sub.href.startsWith("#") && pathname === "/dashboard") {
                      e.preventDefault();
                      const target = document.querySelector(sub.href);
                      target?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }
                  }}
                  className="flex min-h-8 items-center rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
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
        "hidden md:flex md:shrink-0 md:flex-col md:border-r md:border-sidebar-border md:bg-sidebar md:transition-[width] md:duration-150",
        sidebarCollapsed ? "md:w-16" : "md:w-60"
      )}
    >
      {/* Top logo & collapse toggle */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-sidebar-border px-3",
          sidebarCollapsed ? "justify-center" : "justify-between px-4"
        )}
      >
        <ExamAheadLogo collapsed={sidebarCollapsed} />
        {!sidebarCollapsed ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            aria-expanded={true}
          >
            <PanelLeftClose className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      {sidebarCollapsed ? (
        <div className="flex justify-center border-b border-sidebar-border py-2">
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
        <div className="flex flex-col gap-1">{primaryItems.map(renderNavItem)}</div>

        <div className="border-t border-sidebar-border pt-3">
          {!sidebarCollapsed ? (
            <p className="mb-1.5 px-2.5 text-[11px] font-medium text-muted-foreground">
              {locale === "gu" ? "કાર્યક્ષેત્ર" : "Workspace"}
            </p>
          ) : null}
          <div className="flex flex-col gap-1">{workspaceItems.map(renderNavItem)}</div>
        </div>

        <div className="mt-auto border-t border-sidebar-border pt-3">
          <div className="flex flex-col gap-1">{supportItems.map(renderNavItem)}</div>
        </div>
      </nav>

      {/* User profile footer */}
      <div className="border-t border-sidebar-border p-3">
        <Link
          href={session?.user ? "/me/profile" : "/login"}
          className={cn(
            "flex items-center gap-2.5 rounded-md p-1 transition-colors hover:bg-background/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            sidebarCollapsed && "justify-center"
          )}
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
            {displayName
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase() || "EA"}
          </div>
          {!sidebarCollapsed ? (
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-xs font-semibold text-sidebar-foreground">
                {session?.user ? displayName : "Guest / Sign In"}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                {session?.user ? displaySub : "Public discovery mode"}
              </span>
            </div>
          ) : null}
        </Link>
      </div>
    </aside>
  );
}
