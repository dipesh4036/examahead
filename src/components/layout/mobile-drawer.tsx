"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { signOut } from "next-auth/react";
import { LogIn, LogOut, UserPlus, X } from "lucide-react";
import {
  getNavigationItems,
  isNavItemActive,
  type NavCapabilities,
} from "@/config/navigation";
import { NavigationItem } from "@/components/layout/navigation-item";

interface MobileDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  capabilities: NavCapabilities;
}

export function MobileDrawer({
  open,
  onOpenChange,
  capabilities,
}: MobileDrawerProps) {
  const pathname = usePathname();
  const items = getNavigationItems(capabilities);

  const primaryItems = items.filter((item) => item.section === "primary");
  const exploreItems = items.filter((item) => item.section === "explore");
  const workspaceItems = items.filter((item) => item.section === "workspace");
  const adminItems = items.filter((item) => item.section === "admin");

  const loginHref =
    pathname && pathname !== "/login"
      ? `/login?callbackUrl=${encodeURIComponent(pathname)}`
      : "/login";

  React.useEffect(() => {
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-foreground/40 md:hidden" />
        <Dialog.Popup
          id="mobile-navigation-drawer"
          className="fixed inset-y-0 left-0 z-50 flex w-[min(280px,88vw)] flex-col border-r border-border bg-card md:hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="min-w-0">
              <Dialog.Title className="type-job-title font-bold text-primary">
                ExamAhead
              </Dialog.Title>
              <Dialog.Description className="type-caption text-muted-foreground">
                Gujarat exam companion
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close navigation menu"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-hover active:bg-active"
            >
              <X className="size-5" aria-hidden="true" />
            </Dialog.Close>
          </div>

          <nav
            aria-label="Mobile navigation drawer"
            className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-3"
          >
            <div className="flex flex-col gap-1">
              {primaryItems.map((item) => (
                <NavigationItem
                  key={item.id}
                  item={item}
                  active={isNavItemActive(item, pathname)}
                  onSelect={() => onOpenChange(false)}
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
                    onSelect={() => onOpenChange(false)}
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
                    onSelect={() => onOpenChange(false)}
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
                    onSelect={() => onOpenChange(false)}
                  />
                ))}
              </div>
            ) : null}

            {capabilities.authenticated && !capabilities.onboardingCompleted ? (
              <div className="border-t border-border pt-3">
                <Link
                  href="/onboarding"
                  onClick={() => onOpenChange(false)}
                  className="flex min-h-11 items-center gap-3 rounded-md bg-selected px-3 type-body font-semibold text-selected-foreground"
                >
                  <UserPlus className="size-[18px] shrink-0" aria-hidden="true" />
                  <span>Complete Onboarding</span>
                </Link>
              </div>
            ) : null}
          </nav>

          <div className="border-t border-border p-3">
            {capabilities.authenticated ? (
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  void signOut({ callbackUrl: "/login" });
                }}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-border bg-card px-3 type-body font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
              >
                <LogOut className="size-[18px] shrink-0" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href={loginHref}
                  onClick={() => onOpenChange(false)}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-border bg-card px-3 type-body font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
                >
                  <LogIn className="size-[18px] shrink-0" aria-hidden="true" />
                  <span>Login</span>
                </Link>
                <Link
                  href="/register"
                  onClick={() => onOpenChange(false)}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-3 type-body font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active"
                >
                  <UserPlus className="size-[18px] shrink-0" aria-hidden="true" />
                  <span>Register</span>
                </Link>
              </div>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
