"use client";

import * as React from "react";
import type { NavCapabilities } from "@/config/navigation";
import { AppHeader } from "@/components/layout/app-header";
import { DesktopSidebar } from "@/components/layout/desktop-sidebar";
import { MobileDrawer } from "@/components/layout/mobile-drawer";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { PageContainer } from "@/components/layout/page-container";
import { SiteFooter } from "@/components/layout/site-footer";

interface ApplicationShellProps {
  capabilities: NavCapabilities;
  children: React.ReactNode;
}

export function ApplicationShell({
  capabilities,
  children,
}: ApplicationShellProps) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  return (
    <div className="flex min-h-dvh w-full bg-background text-foreground">
      <React.Suspense
        fallback={
          <aside
            aria-hidden="true"
            className="hidden shrink-0 border-r border-border bg-card md:block md:w-[195px] lg:w-[228px]"
          />
        }
      >
        <DesktopSidebar capabilities={capabilities} />
      </React.Suspense>

      <div className="flex min-w-0 flex-1 flex-col">
        <React.Suspense
          fallback={
            <header
              aria-hidden="true"
              className="min-h-14 shrink-0 border-b border-border bg-card md:min-h-16"
            />
          }
        >
          <AppHeader
            capabilities={capabilities}
            drawerOpen={drawerOpen}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        </React.Suspense>
        <PageContainer>{children}</PageContainer>
        <SiteFooter />
      </div>

      <React.Suspense fallback={null}>
        <MobileNavigation
          capabilities={capabilities}
          drawerOpen={drawerOpen}
          onOpenDrawer={() => setDrawerOpen(true)}
        />
        <MobileDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          capabilities={capabilities}
        />
      </React.Suspense>
    </div>
  );
}
