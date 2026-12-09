"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Bell,
  ChevronRight,
  Languages,
  LogIn,
  LogOut,
  Search,
  Settings,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ExamAheadLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DASHBOARD_NAV_ITEMS } from "@/config/navigation";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { MOCK_RECRUITMENTS } from "@/features/jobs/data/mock-jobs";
import { MOCK_UPDATES } from "@/features/dashboard/data/mock-data";
import { NOTIFICATION_CATEGORY_META } from "@/features/workspace/data/mock-workspace";

export function AppHeader() {
  const {
    locale,
    toggleLocale,
    activeNavId,
    commandOpen,
    setCommandOpen,
    notifications,
    markAllNotificationsRead,
    profile,
    resetDemoData,
  } = useDashboard();
  const { data: session } = useSession();

  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  const activeNav = DASHBOARD_NAV_ITEMS.find((item) => item.id === activeNavId);
  const activeLabel = pathname.startsWith("/jobs/")
    ? locale === "gu"
      ? "ભરતી વિગતો"
      : "Job Details"
    : pathname === "/jobs"
      ? locale === "gu"
        ? "ભરતી શોધો"
        : "Discover Jobs"
      : pathname.startsWith("/exams/calendar")
        ? locale === "gu"
          ? "પરીક્ષા કેલેન્ડર"
          : "Exam Calendar"
        : pathname.startsWith("/exams/")
          ? locale === "gu"
            ? "પરીક્ષા હબ"
            : "Exam Hub"
          : pathname === "/exams"
            ? locale === "gu"
              ? "પરીક્ષાઓ"
              : "Exams"
            : pathname.startsWith("/preparation/syllabus")
              ? locale === "gu"
                ? "અભ્યાસક્રમ"
                : "Syllabus"
              : pathname.startsWith("/preparation/papers")
                ? locale === "gu"
                  ? "અગાઉના પેપરો"
                  : "Previous Papers"
                : pathname.startsWith("/preparation")
                  ? locale === "gu"
                    ? "તૈયારી"
                    : "Preparation"
                  : pathname.startsWith("/updates/")
                    ? locale === "gu"
                      ? "અપડેટ્સ"
                      : "Updates"
                    : pathname === "/updates"
                      ? locale === "gu"
                        ? "તાજા અપડેટ્સ"
                        : "Latest Updates"
                      : pathname === "/me/applications"
                        ? locale === "gu"
                          ? "મારી અરજીઓ"
                          : "My Applications"
                        : pathname === "/me/saved"
                          ? locale === "gu"
                            ? "સાચવેલા સંસાધનો"
                            : "Saved Resources"
                          : pathname === "/me/notifications"
                            ? locale === "gu"
                              ? "સૂચનાઓ"
                              : "Notifications"
                            : pathname === "/me/profile"
                              ? locale === "gu"
                                ? "પ્રોફાઇલ"
                                : "Profile"
                              : pathname === "/me/documents"
                                ? locale === "gu"
                                  ? "દસ્તાવેજ ચેકલિસ્ટ"
                                  : "Document Checklist"
                                : pathname === "/settings"
                                  ? locale === "gu"
                                    ? "સેટિંગ્સ"
                                    : "Settings"
                                  : activeNav
                                    ? locale === "gu"
                                      ? activeNav.labelGu
                                      : activeNav.label
                                    : locale === "gu"
                                      ? "ઝાંખી"
                                      : "Overview";

  const unreadCount = notifications.filter((n) => n.unread).length;

  const trimmed = query.trim().toLowerCase();
  const matchingJobs = MOCK_RECRUITMENTS.filter(
    (job) =>
      !trimmed ||
      job.title.toLowerCase().includes(trimmed) ||
      job.authorityShort.toLowerCase().includes(trimmed) ||
      job.adNumber.toLowerCase().includes(trimmed)
  ).slice(0, 4);

  const matchingUpdates = MOCK_UPDATES.filter(
    (u) =>
      !trimmed ||
      u.title.toLowerCase().includes(trimmed) ||
      u.authority.toLowerCase().includes(trimmed)
  ).slice(0, 3);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-xs md:px-5 lg:px-6">
        {/* Left: Mobile Logo + Desktop Breadcrumb */}
        <div className="flex min-w-0 items-center gap-2 md:gap-3">
          <div className="md:hidden">
            <ExamAheadLogo className="[&>span:last-child]:max-[420px]:hidden" />
          </div>

          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-1.5 text-sm md:flex"
          >
            <Link
              href="/dashboard"
              className="font-medium text-muted-foreground hover:text-foreground"
            >
              {locale === "gu" ? "ડેશબોર્ડ" : "Dashboard"}
            </Link>
            {pathname.startsWith("/jobs/") ? (
              <>
                <ChevronRight
                  className="size-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <Link
                  href="/jobs"
                  className="font-medium text-muted-foreground hover:text-foreground"
                >
                  {locale === "gu" ? "ભરતી શોધો" : "Jobs"}
                </Link>
              </>
            ) : null}
            <ChevronRight
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span className="truncate font-semibold text-foreground">
              {activeLabel}
            </span>
          </nav>
        </div>

        {/* Right: Command+K Search, Language, Theme, Notifications, Profile */}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCommandOpen(true)}
            aria-label="Open global search (Command + K)"
            className="min-h-11 gap-2 px-2.5 text-muted-foreground md:min-h-9 md:w-52 md:justify-between lg:w-64"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden truncate text-xs md:inline">
                {locale === "gu" ? "પરીક્ષા કે ભરતી શોધો..." : "Search exams, jobs..."}
              </span>
            </span>
            <kbd className="hidden rounded-sm border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground md:inline">
              ⌘K
            </kbd>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleLocale}
            aria-label={
              locale === "en"
                ? "Switch language to Gujarati"
                : "Switch language to English"
            }
            className="min-h-11 px-2.5 md:min-h-9"
          >
            <Languages className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {locale === "en" ? "ગુજરાતી" : "English"}
            </span>
          </Button>

          <ThemeToggle />

          {/* Notification dropdown */}
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="relative min-h-11 min-w-11 md:min-h-9 md:min-w-9"
                >
                  <Bell className="size-4" aria-hidden="true" />
                  {unreadCount > 0 ? (
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brass" />
                  ) : null}
                </Button>
              }
            />
            <PopoverContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <span className="text-sm font-semibold text-foreground">
                  {locale === "gu" ? "સૂચનાઓ" : "Notifications"}
                </span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-medium text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                  >
                    {locale === "gu" ? "બધી વાંચેલી કરો" : "Mark all read"}
                  </button>
                ) : (
                  <span className="text-xs text-muted-foreground">All caught up</span>
                )}
              </div>
              <div className="flex max-h-72 flex-col divide-y divide-border-subtle overflow-y-auto">
                {notifications.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "flex flex-col gap-1 px-4 py-3 text-xs",
                      item.unread && "bg-accent/50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="neutral">
                        {NOTIFICATION_CATEGORY_META[item.category].label}
                      </Badge>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {item.timeAgo}
                      </span>
                    </div>
                    <p className="font-medium text-foreground">
                      {locale === "gu" ? item.titleGu : item.title}
                    </p>
                  </div>
                ))}
              </div>
              <div className="border-t border-border px-4 py-2.5 text-center">
                <PopoverClose
                  render={
                    <Link
                      href="/me/notifications"
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      View all notifications
                    </Link>
                  }
                />
              </div>
            </PopoverContent>
          </Popover>

          {/* Profile dropdown */}
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Open profile menu"
                  className="min-h-11 min-w-11 md:min-h-9 md:min-w-9"
                >
                  <User className="size-4" aria-hidden="true" />
                </Button>
              }
            />
            <PopoverContent align="end" className="w-64 p-3">
              <div className="flex flex-col gap-0.5 border-b border-border pb-3">
                <p className="text-sm font-semibold text-foreground">
                  {session?.user?.name ?? (session?.user ? profile.name : "Guest Aspirant")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {session?.user?.email ?? "Sign in to sync your profile"}
                </p>
              </div>
              <div className="mt-2 flex flex-col gap-1">
                {session?.user ? (
                  <>
                    <PopoverClose
                      render={
                        <Link
                          href="/me/profile"
                          className="flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                        >
                          <User className="size-3.5" aria-hidden="true" />
                          <span>Profile &amp; Eligibility</span>
                        </Link>
                      }
                    />
                    <PopoverClose
                      render={
                        <Link
                          href="/me/documents"
                          className="flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                        >
                          <Settings className="size-3.5" aria-hidden="true" />
                          <span>Document Checklist</span>
                        </Link>
                      }
                    />
                    <PopoverClose
                      render={
                        <Link
                          href="/settings"
                          className="flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                        >
                          <Settings className="size-3.5" aria-hidden="true" />
                          <span>Settings</span>
                        </Link>
                      }
                    />
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoData();
                        void signOut({ callbackUrl: "/login" });
                      }}
                      className="flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-danger-foreground transition-colors hover:bg-danger/60"
                    >
                      <LogOut className="size-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </>
                ) : (
                  <PopoverClose
                    render={
                      <Link
                        href="/login"
                        className="flex min-h-9 w-full items-center gap-2 rounded-md bg-primary px-2.5 text-left text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                      >
                        <LogIn className="size-3.5" aria-hidden="true" />
                        <span>Sign In with Google</span>
                      </Link>
                    }
                  />
                )}
              </div>
              <div className="border-t border-border px-4 py-2.5 text-center">
                <PopoverClose
                  render={
                    <Link
                      href="/me/notifications"
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      View all notifications
                    </Link>
                  }
                />
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </header>

      {/* Global Search Command Palette */}
      <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
        <DialogContent closeLabel="Close global search" className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {locale === "gu" ? "ભરતી અને પરીક્ષાઓ શોધો" : "Search ExamAhead"}
            </DialogTitle>
            <DialogDescription>
              {locale === "gu"
                ? "જાહેરાત ક્રમાંક, બોર્ડ અથવા પરીક્ષાના નામથી શોધો."
                : "Filter mock recruitment posts, boards, and updates."}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="GPSC, GSSSB, Clerk, 212/2026-27..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-muted-foreground">
                Recruitment ({matchingJobs.length})
              </p>
              {matchingJobs.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No matching recruitment items.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-border-subtle rounded-md border border-border">
                  {matchingJobs.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => {
                        setCommandOpen(false);
                        router.push(`/jobs/${job.slug}`);
                      }}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 text-left text-xs transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate font-semibold text-foreground">
                          {locale === "gu" ? job.titleGu : job.title}
                        </span>
                        <span className="text-muted-foreground">
                          {job.authorityShort}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                        {job.adNumber}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-muted-foreground">
                Updates ({matchingUpdates.length})
              </p>
              <div className="flex flex-col divide-y divide-border-subtle rounded-md border border-border">
                {matchingUpdates.map((upd) => (
                  <a
                    key={upd.id}
                    href="#latest-updates"
                    onClick={() => setCommandOpen(false)}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="truncate font-medium text-foreground">
                      {locale === "gu" ? upd.titleGu : upd.title}
                    </span>
                    <Badge variant="neutral">{upd.authority}</Badge>
                  </a>
                ))}
              </div>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
