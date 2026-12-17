"use client";

import * as React from "react";
import { SessionProvider } from "next-auth/react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import {
  GUEST_CAPABILITIES,
  ShellCapabilitiesProvider,
  type ShellCapabilities,
} from "@/components/layout/shell-capabilities-context";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DashboardProvider } from "@/features/dashboard/context/dashboard-context";

export function ApplicationShell({
  capabilities = GUEST_CAPABILITIES,
  children,
}: {
  capabilities?: ShellCapabilities;
  children: React.ReactNode;
}) {
  return (
    <SessionProvider>
      <ShellCapabilitiesProvider capabilities={capabilities}>
        <DashboardProvider>
          <TooltipProvider>
            <div className="flex min-h-dvh w-full bg-background text-foreground">
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                Skip to main content
              </a>

              <React.Suspense
                fallback={
                  <div className="hidden shrink-0 border-r border-sidebar-border bg-sidebar md:block md:w-16 lg:w-[var(--shell-sidebar-width)]" />
                }
              >
                <AppSidebar />
              </React.Suspense>

              <div className="flex min-w-0 flex-1 flex-col">
                <React.Suspense
                  fallback={
                    <div className="h-14 border-b border-border bg-card md:h-16" />
                  }
                >
                  <AppHeader />
                </React.Suspense>
                <main
                  id="main-content"
                  tabIndex={-1}
                  className="flex flex-1 flex-col gap-6 p-4 pb-24 outline-none md:p-6 md:pb-8"
                >
                  {children}
                </main>
              </div>

              <React.Suspense fallback={null}>
                <MobileNavigation />
              </React.Suspense>
            </div>
          </TooltipProvider>
        </DashboardProvider>
      </ShellCapabilitiesProvider>
    </SessionProvider>
  );
}
