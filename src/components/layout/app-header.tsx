"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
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
import { useShellCapabilities } from "@/components/layout/shell-capabilities-context";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/reui/badge";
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
import {
  getQuickSearchLinks,
  resolveBreadcrumbLabel,
} from "@/config/navigation";
import { NOTIFICATION_CATEGORY_META } from "@/config/notifications";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";

export function AppHeader() {
  const {
    locale,
    toggleLocale,
    commandOpen,
    setCommandOpen,
    notifications,
    markAllNotificationsRead,
    profile,
  } = useDashboard();
  const caps = useShellCapabilities();

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  const activeLabel = resolveBreadcrumbLabel(pathname, locale);
  const unreadCount = notifications.filter((n) => n.unread).length;
  const trimmed = query.trim();

  const fullPath = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;
  const loginHref = `/login?callbackUrl=${encodeURIComponent(fullPath)}`;

  const quickLinks = React.useMemo(
    () =>
      getQuickSearchLinks({
        authenticated: caps.authenticated,
        onboardingCompleted: caps.onboardingCompleted,
        isAdmin: caps.isAdmin,
        query,
        locale,
      }),
    [
      caps.authenticated,
      caps.onboardingCompleted,
      caps.isAdmin,
      query,
      locale,
    ]
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-xs md:h-16 md:gap-3 md:px-6">
        {/* Left: Mobile Logo + Desktop Breadcrumb */}
        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
          <Link
            href={
              caps.authenticated && caps.onboardingCompleted
                ? "/dashboard"
                : "/jobs"
            }
            aria-label="ExamAhead home"
            className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
          >
            <ExamAheadLogo className="[&>span:last-child]:max-[480px]:hidden" />
          </Link>

          {pathname === "/dashboard" ? (
            <span
              aria-current="page"
              className="hidden truncate text-sm font-semibold text-foreground md:inline"
            >
              {activeLabel}
            </span>
          ) : (
            <nav
              aria-label="Breadcrumb"
              className="hidden min-w-0 items-center gap-1.5 text-sm md:flex"
            >
              <Link
                href={
                  caps.authenticated && caps.onboardingCompleted
                    ? "/dashboard"
                    : "/jobs"
                }
                className="shrink-0 font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {caps.authenticated && caps.onboardingCompleted
                  ? locale === "gu"
                    ? "હોમ"
                    : "Home"
                  : "ExamAhead"}
              </Link>
              {pathname.startsWith("/jobs/") ? (
                <>
                  <ChevronRight
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Link
                    href="/jobs"
                    className="shrink-0 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {locale === "gu" ? "ભરતી" : "Jobs"}
                  </Link>
                </>
              ) : pathname.startsWith("/updates/") ? (
                <>
                  <ChevronRight
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Link
                    href="/updates"
                    className="shrink-0 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {locale === "gu" ? "અપડેટ્સ" : "Updates"}
                  </Link>
                </>
              ) : pathname.startsWith("/exams/") ? (
                <>
                  <ChevronRight
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Link
                    href="/exams"
                    className="shrink-0 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {locale === "gu" ? "પરીક્ષાઓ" : "Exams"}
                  </Link>
                </>
              ) : pathname.startsWith("/preparation/") ? (
                <>
                  <ChevronRight
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Link
                    href="/preparation"
                    className="shrink-0 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {locale === "gu" ? "તૈયારી" : "Study"}
                  </Link>
                </>
              ) : null}
              <ChevronRight
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span
                aria-current="page"
                className="truncate font-semibold text-foreground"
              >
                {activeLabel}
              </span>
            </nav>
          )}
        </div>

        {/* Right: Quick Search, Language, Theme, Session Actions */}
        <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCommandOpen(true)}
            className="min-h-11 min-w-11 gap-2 border border-border/80 bg-background/60 px-2.5 text-muted-foreground hover:bg-hover hover:text-foreground md:min-h-9 md:w-48 md:justify-between lg:w-60"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only md:hidden">
                {locale === "gu" ? "ઝડપી શોધ ખોલો" : "Open quick search"}
              </span>
              <span className="hidden truncate text-xs md:inline">
                {locale === "gu"
                  ? "ભરતી શોધો..."
                  : "Search jobs..."}
              </span>
            </span>
            <kbd
              aria-hidden="true"
              className="hidden rounded-sm border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground md:inline"
            >
              ⌘K
            </kbd>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleLocale}
            aria-label={
              locale === "en"
                ? "ગુજરાતી — Switch language to Gujarati"
                : "English — Switch language to English"
            }
            className="min-h-11 min-w-11 gap-1.5 px-2 text-muted-foreground hover:text-foreground md:min-h-9 md:px-2.5"
          >
            <Languages className="size-4 shrink-0" aria-hidden="true" />
            <span className="hidden text-xs font-medium sm:inline">
              {locale === "en" ? "ગુજરાતી" : "English"}
            </span>
          </Button>

          <ThemeToggle />

          {!caps.authenticated ? (
            <Link
              href={loginHref}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9"
            >
              <LogIn className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{locale === "gu" ? "સાઇન ઇન" : "Sign in"}</span>
            </Link>
          ) : (
            <>
              {/* Notifications Popover */}
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Notifications (${unreadCount} unread)`}
                      className="relative min-h-11 min-w-11 text-muted-foreground hover:text-foreground md:min-h-9 md:min-w-9"
                    >
                      <Bell className="size-4" aria-hidden="true" />
                      {unreadCount > 0 ? (
                        <span className="absolute top-2 right-2 size-2 rounded-full bg-primary" />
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
                        className="rounded-sm text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {locale === "gu" ? "બધી વાંચેલી કરો" : "Mark all read"}
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {locale === "gu" ? "બધી વાંચેલી" : "All caught up"}
                      </span>
                    )}
                  </div>
                  <div className="flex max-h-72 flex-col divide-y divide-border-subtle overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                        {locale === "gu"
                          ? "હાલ કોઈ નવી સૂચના નથી."
                          : "No notifications yet."}
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          className={cn(
                            "flex flex-col gap-1 px-4 py-3 text-xs",
                            item.unread && "bg-selected/60"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="neutral">
                              {locale === "gu"
                                ? NOTIFICATION_CATEGORY_META[item.category]
                                    .labelGu
                                : NOTIFICATION_CATEGORY_META[item.category].label}
                            </Badge>
                            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                              {item.timeAgo}
                            </span>
                          </div>
                          <p className="font-medium text-foreground">
                            {locale === "gu" ? item.titleGu : item.title}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                  {caps.onboardingCompleted ? (
                    <div className="border-t border-border px-4 py-2.5 text-center">
                      <PopoverClose
                        render={
                          <Link
                            href="/me/notifications"
                            className="text-xs font-semibold text-link hover:underline"
                          >
                            {locale === "gu"
                              ? "બધી સૂચનાઓ જુઓ"
                              : "View all notifications"}
                          </Link>
                        }
                      />
                    </div>
                  ) : null}
                </PopoverContent>
              </Popover>

              {/* Profile Popover */}
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Open account menu"
                      className="min-h-11 min-w-11 text-muted-foreground hover:text-foreground md:min-h-9 md:min-w-9"
                    >
                      <User className="size-4" aria-hidden="true" />
                    </Button>
                  }
                />
                <PopoverContent align="end" className="w-64 p-3">
                  <div className="flex flex-col gap-0.5 border-b border-border pb-3">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {caps.userName || profile.name || "Aspirant"}
                    </p>
                    {caps.userEmail ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {caps.userEmail}
                      </p>
                    ) : null}
                  </div>
                  <div className="mt-2 flex flex-col gap-1">
                    {caps.onboardingCompleted ? (
                      <>
                        <PopoverClose
                          render={
                            <Link
                              href="/me/profile"
                              className="flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-hover"
                            >
                              <User className="size-3.5" aria-hidden="true" />
                              <span>
                                {locale === "gu"
                                  ? "પ્રોફાઇલ અને પાત્રતા"
                                  : "Profile & Eligibility"}
                              </span>
                            </Link>
                          }
                        />
                        <PopoverClose
                          render={
                            <Link
                              href="/settings"
                              className="flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-hover"
                            >
                              <Settings
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {locale === "gu" ? "સેટિંગ્સ" : "Settings"}
                              </span>
                            </Link>
                          }
                        />
                      </>
                    ) : (
                      <PopoverClose
                        render={
                          <Link
                            href="/onboarding"
                            className="flex min-h-9 w-full items-center gap-2 rounded-md bg-accent px-2.5 text-left text-xs font-semibold text-accent-foreground transition-colors hover:bg-hover"
                          >
                            <User className="size-3.5" aria-hidden="true" />
                            <span>
                              {locale === "gu"
                                ? "ઓનબોર્ડિંગ પૂર્ણ કરો"
                                : "Complete Onboarding"}
                            </span>
                          </Link>
                        }
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void signOut({ callbackUrl: "/login" });
                      }}
                      className="flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-danger-foreground transition-colors hover:bg-danger/60"
                    >
                      <LogOut className="size-3.5" aria-hidden="true" />
                      <span>{locale === "gu" ? "સાઇન આઉટ" : "Sign Out"}</span>
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
            </>
          )}
        </div>
      </header>

      {/* Quick Navigation & Jobs Search Dialog */}
      <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
        <DialogContent closeLabel="Close quick search" className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {locale === "gu"
                ? "ઝડપી નેવિગેશન અને ભરતી શોધ"
                : "Quick Navigation & Jobs Search"}
            </DialogTitle>
            <DialogDescription>
              {locale === "gu"
                ? "ભરતીઓમાં કીવર્ડ શોધો અથવા વિભાગ પર જાઓ."
                : "Search recruitment listings by keyword or jump directly to a section."}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setCommandOpen(false);
                router.push(
                  trimmed ? `/jobs?q=${encodeURIComponent(trimmed)}` : "/jobs"
                );
              }}
              className="relative"
            >
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  locale === "gu"
                    ? "GPSC, GSSSB, ક્લાર્ક, 212/2026-27..."
                    : "GPSC, GSSSB, Clerk, 212/2026-27..."
                }
                className="pl-9"
              />
            </form>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-muted-foreground">
                {locale === "gu" ? "ઝડપી લિંક્સ" : "Quick Links"}
              </p>
              <div className="flex flex-col divide-y divide-border-subtle rounded-md border border-border">
                {quickLinks.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      setCommandOpen(false);
                      router.push(item.href);
                    }}
                    className="flex min-h-11 items-center justify-between gap-3 px-3 py-2 text-left text-xs transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="truncate font-semibold text-foreground">
                      {item.label}
                    </span>
                    <Badge variant="neutral">{item.tag}</Badge>
                  </button>
                ))}
              </div>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
