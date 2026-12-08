"use client";

import * as React from "react";
import {
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  FolderKanban,
  Home,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ExamAheadLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  icon: LucideIcon;
  mobilePrimary?: boolean;
}

export const DEFAULT_APP_NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", href: "#home", icon: Home, mobilePrimary: true },
  { id: "jobs", label: "Jobs", href: "#jobs", icon: Briefcase, mobilePrimary: true },
  { id: "updates", label: "Updates", href: "#updates", icon: Bell, mobilePrimary: true },
  { id: "exams", label: "Exams", href: "#exams", icon: Calendar, mobilePrimary: true },
  { id: "preparation", label: "Preparation", href: "#preparation" },
  { id: "workspace", label: "Workspace", href: "#workspace" },
].map((item) => ({
  ...item,
  icon:
    item.icon ??
    (item.id === "preparation" ? BookOpen : FolderKanban),
}));

export interface AppShellProps {
  children: React.ReactNode;
  navItems?: NavItem[];
  activeNavId?: string;
  onNavSelect?: (id: string) => void;
  headerTitle?: string;
  headerActions?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  className?: string;
}

export function AppShell({
  children,
  navItems = DEFAULT_APP_NAV_ITEMS,
  activeNavId = "home",
  onNavSelect,
  headerTitle = "ExamAhead",
  headerActions,
  sidebarFooter,
  className,
}: AppShellProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [moreOpen, setMoreOpen] = React.useState(false);

  const mobilePrimaryItems = navItems
    .filter((item) => item.mobilePrimary)
    .slice(0, 4);
  const mobileOverflowItems = navItems.filter(
    (item) => !mobilePrimaryItems.some((primary) => primary.id === item.id)
  );

  const handleSelect = (id: string) => {
    onNavSelect?.(id);
    setMoreOpen(false);
  };

  return (
    <div className={cn("flex min-h-screen w-full bg-background text-foreground", className)}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Skip to main content
      </a>

      {/* Desktop / Tablet Sidebar: 240px expanded, 64px collapsed */}
      <aside
        aria-label="Primary navigation"
        className={cn(
          "hidden md:flex md:shrink-0 md:flex-col md:border-r md:border-border md:bg-sidebar md:transition-[width] md:duration-150",
          collapsed ? "md:w-16" : "md:w-60"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-sidebar-border px-3",
            collapsed ? "justify-center" : "justify-between px-4"
          )}
        >
          <ExamAheadLogo collapsed={collapsed} />
          {!collapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              aria-expanded={true}
            >
              <PanelLeftClose className="size-5" aria-hidden="true" />
            </Button>
          ) : null}
        </div>

        {collapsed ? (
          <div className="flex justify-center border-b border-sidebar-border py-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              aria-expanded={false}
            >
              <PanelLeftOpen className="size-5" aria-hidden="true" />
            </Button>
          </div>
        ) : null}

        <nav className="flex flex-1 flex-col gap-1 p-2.5" aria-label="Workspace sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeNavId;
            return (
              <a
                key={item.id}
                href={item.href ?? `#${item.id}`}
                onClick={(e) => {
                  if (onNavSelect) {
                    e.preventDefault();
                    handleSelect(item.id);
                  }
                }}
                aria-current={isActive ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={cn(
                  "flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                  collapsed && "justify-center px-0",
                  isActive
                    ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-secondary"
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </a>
            );
          })}
        </nav>

        {sidebarFooter && !collapsed ? (
          <div className="border-t border-sidebar-border p-3 text-xs text-muted-foreground">
            {sidebarFooter}
          </div>
        ) : null}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 64px Sticky Header */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-xs md:px-5 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="md:hidden">
              <ExamAheadLogo />
            </div>
            <span className="hidden truncate text-sm font-semibold text-foreground md:inline-block">
              {headerTitle}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {headerActions}
            <ThemeToggle />
          </div>
        </header>

        {/* Main Content: 16px mobile, 20px tablet, 24px desktop; 24px section gap */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex flex-1 flex-col gap-6 p-4 pb-24 outline-none md:p-5 md:pb-6 lg:p-6"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation: Home, Jobs, Updates, Exams, More */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-5">
          {mobilePrimaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeNavId;
            return (
              <a
                key={item.id}
                href={item.href ?? `#${item.id}`}
                onClick={(e) => {
                  if (onNavSelect) {
                    e.preventDefault();
                    handleSelect(item.id);
                  }
                }}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  isActive
                    ? "font-semibold text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </a>
            );
          })}

          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger
              aria-label="More navigation options"
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                mobileOverflowItems.some((i) => i.id === activeNavId)
                  ? "font-semibold text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <MoreHorizontal className="size-5 shrink-0" aria-hidden="true" />
              <span>More</span>
            </SheetTrigger>
            <SheetContent side="bottom" closeLabel="Close navigation menu">
              <SheetHeader>
                <SheetTitle>More sections</SheetTitle>
                <SheetDescription>
                  Preparation tools and personal workspace
                </SheetDescription>
              </SheetHeader>
              <SheetBody className="flex flex-col gap-1.5">
                {mobileOverflowItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === activeNavId;
                  return (
                    <a
                      key={item.id}
                      href={item.href ?? `#${item.id}`}
                      onClick={(e) => {
                        if (onNavSelect) {
                          e.preventDefault();
                          handleSelect(item.id);
                        } else {
                          setMoreOpen(false);
                        }
                      }}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive
                          ? "bg-accent font-semibold text-accent-foreground"
                          : "text-foreground hover:bg-secondary"
                      )}
                    >
                      <Icon className="size-5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
              </SheetBody>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </div>
  );
}
