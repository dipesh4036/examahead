"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useSession } from "next-auth/react";
import { DASHBOARD_NAV_ITEMS } from "@/config/navigation";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";

const MOBILE_SHORT_LABELS: Record<string, { en: string; gu: string }> = {
  overview: { en: "Home", gu: "હોમ" },
  "discover-jobs": { en: "Jobs", gu: "ભરતી" },
  "latest-updates": { en: "Updates", gu: "અપડેટ" },
  exams: { en: "Exams", gu: "પરીક્ષા" },
};

export function MobileNavigation() {
  const pathname = usePathname();
  const { locale, activeNavId, setActiveNavId, setSavedOnly, profile } = useDashboard();
  const { data: session } = useSession();
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const primaryItems = DASHBOARD_NAV_ITEMS.filter((i) => i.mobilePrimary).slice(0, 4);
  const overflowItems = DASHBOARD_NAV_ITEMS.filter(
    (i) => !primaryItems.some((p) => p.id === i.id)
  );

  const handleSelect = (id: string, href: string) => {
    setActiveNavId(id);
    if (id === "saved-jobs") setSavedOnly(true);
    else if (id === "discover-jobs") setSavedOnly(false);
    setDrawerOpen(false);
    if (href.startsWith("#")) {
      document.querySelector(href)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid grid-cols-5">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            (item.id === "overview" && pathname === "/dashboard") ||
            (item.id === "discover-jobs" && pathname.startsWith("/jobs")) ||
            (item.id === "latest-updates" && pathname.startsWith("/updates")) ||
            (item.id === "exams" && pathname.startsWith("/exams")) ||
            activeNavId === item.id;
          const short = MOBILE_SHORT_LABELS[item.id];
          const label = short
            ? locale === "gu"
              ? short.gu
              : short.en
            : locale === "gu"
              ? item.labelGu
              : item.label;
          const resolvedHref = item.href.startsWith("#")
            ? pathname === "/dashboard"
              ? item.href
              : `/dashboard${item.href}`
            : item.href;
          return (
            <Link
              key={item.id}
              href={resolvedHref}
              onClick={(e) => {
                if (item.href.startsWith("#") && pathname === "/dashboard") {
                  e.preventDefault();
                }
                handleSelect(item.id, item.href);
              }}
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
              "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              overflowItems.some((i) => i.id === activeNavId)
                ? "font-semibold text-primary"
                : "text-muted-foreground"
            )}
          >
            <MoreHorizontal className="size-5 shrink-0" aria-hidden="true" />
            <span>{locale === "gu" ? "વધુ" : "More"}</span>
          </SheetTrigger>
          <SheetContent side="bottom" closeLabel="Close navigation drawer">
            <SheetHeader>
              <SheetTitle>
                {session?.user?.name || profile.name || (locale === "gu" ? "ઉમેદવાર" : "Aspirant")}
              </SheetTitle>
              <SheetDescription>
                {profile.qualifications[0]?.degree
                  ? `${profile.qualifications[0].degree} · ${profile.category}`
                  : locale === "gu"
                    ? "વ્યક્તિગત ભરતી કાર્યસ્થળ"
                    : "Personal recruitment workspace"}
              </SheetDescription>
            </SheetHeader>
            <SheetBody className="flex flex-col gap-1">
              {overflowItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeNavId === item.id;
                const short = MOBILE_SHORT_LABELS[item.id];
          const label = short
            ? locale === "gu"
              ? short.gu
              : short.en
            : locale === "gu"
              ? item.labelGu
              : item.label;
                const resolvedHref = item.href.startsWith("#")
                  ? pathname === "/dashboard"
                    ? item.href
                    : `/dashboard${item.href}`
                  : item.href;
                return (
                  <Link
                    key={item.id}
                    href={resolvedHref}
                    onClick={(e) => {
                      if (item.href.startsWith("#") && pathname === "/dashboard") {
                        e.preventDefault();
                      }
                      handleSelect(item.id, item.href);
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-12 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "bg-accent font-semibold text-accent-foreground"
                        : "text-foreground hover:bg-secondary"
                    )}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </SheetBody>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
