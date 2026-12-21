"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { cn } from "cn";
import {
  getMobileBottomNavItems,
  isNavItemActive,
  type NavCapabilities,
} from "@/config/navigation";

interface MobileNavigationProps {
  capabilities: NavCapabilities;
  drawerOpen: boolean;
  onOpenDrawer: () => void;
}

export function MobileNavigation({
  capabilities,
  drawerOpen,
  onOpenDrawer,
}: MobileNavigationProps) {
  const pathname = usePathname();
  const bottomItems = getMobileBottomNavItems(capabilities);

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid grid-cols-5">
        {bottomItems.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(item, pathname);
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] leading-tight transition-colors",
                active
                  ? "bg-selected font-semibold text-selected-foreground"
                  : "font-medium text-muted-foreground hover:bg-hover hover:text-foreground"
              )}
            >
              <Icon className="size-[18px] shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenDrawer}
          aria-expanded={drawerOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label="More navigation destinations"
          className={cn(
            "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] leading-tight transition-colors",
            drawerOpen
              ? "bg-selected font-semibold text-selected-foreground"
              : "font-medium text-muted-foreground hover:bg-hover hover:text-foreground"
          )}
        >
          <MoreHorizontal className="size-[18px] shrink-0" aria-hidden="true" />
          <span className="max-w-full truncate">More</span>
        </button>
      </div>
    </nav>
  );
}
