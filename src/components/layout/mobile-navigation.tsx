"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import { LogIn, LogOut, MoreHorizontal, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useShellCapabilities } from "@/components/layout/shell-capabilities-context";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  getMobilePrimaryNavItems,
  getVisibleNavItems,
  isNavItemActive,
} from "@/config/navigation";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";

const MOBILE_SHORT_LABELS: Record<string, { en: string; gu: string }> = {
  overview: { en: "Overview", gu: "ઝાંખી" },
  "discover-jobs": { en: "Jobs", gu: "ભરતી" },
  "latest-updates": { en: "Updates", gu: "અપડેટ" },
  exams: { en: "Exams", gu: "પરીક્ષા" },
  "exam-calendar": { en: "Calendar", gu: "કેલેન્ડર" },
};

export function MobileNavigation() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { locale, profile } = useDashboard();
  const caps = useShellCapabilities();
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const primaryItems = React.useMemo(
    () =>
      getMobilePrimaryNavItems({
        authenticated: caps.authenticated,
        onboardingCompleted: caps.onboardingCompleted,
      }),
    [caps.authenticated, caps.onboardingCompleted]
  );

  const allVisible = React.useMemo(
    () =>
      getVisibleNavItems({
        authenticated: caps.authenticated,
        onboardingCompleted: caps.onboardingCompleted,
        isAdmin: caps.isAdmin,
      }),
    [caps.authenticated, caps.onboardingCompleted, caps.isAdmin]
  );

  const overflowItems = React.useMemo(
    () =>
      allVisible.filter(
        (i) => !primaryItems.some((primary) => primary.id === i.id)
      ),
    [allVisible, primaryItems]
  );

  const moreActive = overflowItems.some((item) =>
    isNavItemActive(item, pathname)
  );

  const fullPath = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;
  const loginHref = `/login?callbackUrl=${encodeURIComponent(fullPath)}`;

  const sheetTitle = caps.authenticated
    ? caps.userName || profile.name || "Aspirant"
    : "ExamAhead";
  const sheetDescription = !caps.authenticated
    ? locale === "gu"
      ? "પર્સનલ વર્કસ્પેસ અને પાત્રતા માટે સાઇન ઇન કરો"
      : "Sign in to access your applications, saved jobs, and eligibility"
    : !caps.onboardingCompleted
      ? locale === "gu"
        ? "તમારી પ્રોફાઇલ પૂર્ણ કરવા માટે ઓનબોર્ડિંગ પૂર્ણ કરો"
        : "Complete onboarding to unlock personalized eligibility"
      : caps.userEmail ||
        (locale === "gu" ? "વ્યક્તિગત ભરતી કાર્યસ્થળ" : "Personal workspace");

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid grid-cols-5">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const isActive = isNavItemActive(item, pathname);
          const short = MOBILE_SHORT_LABELS[item.id];
          const label = short
            ? locale === "gu"
              ? short.gu
              : short.en
            : locale === "gu"
              ? item.labelGu
              : item.label;

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                isActive ? "font-semibold text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          );
        })}

        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger
            aria-label="Open more navigation items"
            className={cn(
              "flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              moreActive ? "font-semibold text-primary" : "text-muted-foreground"
            )}
          >
            <MoreHorizontal className="size-5 shrink-0" aria-hidden="true" />
            <span>{locale === "gu" ? "વધુ" : "More"}</span>
          </SheetTrigger>
          <SheetContent side="bottom" closeLabel="Close navigation drawer">
            <SheetHeader>
              <SheetTitle>{sheetTitle}</SheetTitle>
              <SheetDescription>{sheetDescription}</SheetDescription>
            </SheetHeader>
            <SheetBody className="flex flex-col gap-1">
              {caps.authenticated && !caps.onboardingCompleted ? (
                <Link
                  href="/onboarding"
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-12 items-center gap-3 rounded-md bg-accent px-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <UserPlus className="size-5 shrink-0" aria-hidden="true" />
                  <span>
                    {locale === "gu"
                      ? "ઓનબોર્ડિંગ પૂર્ણ કરો"
                      : "Complete Onboarding"}
                  </span>
                </Link>
              ) : null}

              {overflowItems.map((item) => {
                const Icon = item.icon;
                const isActive = isNavItemActive(item, pathname);
                const label = locale === "gu" ? item.labelGu : item.label;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-12 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "bg-selected font-semibold text-selected-foreground"
                        : "text-foreground hover:bg-hover"
                    )}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}

              <div className="mt-2 border-t border-border pt-2">
                {caps.authenticated ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      void signOut({ callbackUrl: "/login" });
                    }}
                    className="flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left text-sm font-medium text-danger-foreground transition-colors hover:bg-danger/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <LogOut className="size-5 shrink-0" aria-hidden="true" />
                    <span>{locale === "gu" ? "સાઇન આઉટ" : "Sign Out"}</span>
                  </button>
                ) : (
                  <Link
                    href={loginHref}
                    onClick={() => setDrawerOpen(false)}
                    className="flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <LogIn className="size-4 shrink-0" aria-hidden="true" />
                    <span>
                      {locale === "gu"
                        ? "Google સાથે સાઇન ઇન કરો"
                        : "Sign in with Google"}
                    </span>
                  </Link>
                )}
              </div>
            </SheetBody>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
