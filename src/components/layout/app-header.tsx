"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { ChevronRight, LogIn, LogOut, Menu, UserPlus } from "lucide-react";
import {
  getHomeHref,
  resolveBreadcrumbLabel,
  type NavCapabilities,
} from "@/config/navigation";
import { NotificationBell } from "@/components/layout/notification-bell";

interface AppHeaderProps {
  capabilities: NavCapabilities;
  drawerOpen: boolean;
  onOpenDrawer: () => void;
}

export function AppHeader({
  capabilities,
  drawerOpen,
  onOpenDrawer,
}: AppHeaderProps) {
  const pathname = usePathname();
  const homeHref = getHomeHref(capabilities);
  const currentLabel = resolveBreadcrumbLabel(pathname);
  const loginHref =
    pathname && pathname !== "/login"
      ? `/login?callbackUrl=${encodeURIComponent(pathname)}`
      : "/login";

  return (
    <header className="sticky top-0 z-30 flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-2.5 sm:px-4 md:min-h-16 md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          aria-controls="mobile-navigation-drawer"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-hover active:bg-active md:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>

        <Link
          href={homeHref}
          className="truncate type-body font-bold tracking-tight text-primary md:hidden"
        >
          ExamAhead
        </Link>

        <nav
          aria-label="Breadcrumb"
          className="hidden min-w-0 items-center gap-1.5 md:flex"
        >
          <Link
            href={homeHref}
            className="shrink-0 type-meta font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            ExamAhead
          </Link>
          <ChevronRight
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span
            aria-current="page"
            className="truncate type-meta font-semibold text-foreground"
          >
            {currentLabel}
          </span>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <NotificationBell authenticated={capabilities.authenticated} />
        {capabilities.authenticated ? (
          <button
            type="button"
            aria-label="Sign out"
            onClick={() => void signOut({ callbackUrl: "/login" })}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
          >
            <LogOut className="size-4 shrink-0" aria-hidden="true" />
            <span className="hidden min-[340px]:inline">Sign out</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <Link
              href={loginHref}
              aria-label="Login"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
            >
              <LogIn className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden min-[340px]:inline">Login</span>
            </Link>
            <Link
              href="/register"
              aria-label="Register"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-3 type-meta font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active"
            >
              <UserPlus className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden min-[340px]:inline">Register</span>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
