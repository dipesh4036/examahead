"use client";

import Link from "next/link";
import { Briefcase, CalendarDays, GraduationCap, Newspaper } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { DashboardHomeFeeds } from "@/features/dashboard/types";

export function DashboardPlaceholder({
  initialData,
}: {
  initialData: {
    userName: string | null;
    feeds: DashboardHomeFeeds;
  };
}) {
  const { locale } = useDashboard();
  const gu = locale === "gu";

  const quickLinks = [
    {
      href: "/jobs",
      icon: Briefcase,
      label: gu ? "ભરતીઓ" : "Jobs",
      count: initialData.feeds.newRecruitments.items.length,
    },
    {
      href: "/jobs?tab=closing_soon&sort=closing_soon",
      icon: CalendarDays,
      label: gu ? "ટૂંક સમયમાં બંધ" : "Closing Soon",
      count: initialData.feeds.closingSoon.items.length,
    },
    {
      href: "/updates",
      icon: Newspaper,
      label: gu ? "તાજા અપડેટ્સ" : "Updates",
      count: initialData.feeds.latestUpdates.items.length,
    },
    {
      href: "/preparation",
      icon: GraduationCap,
      label: gu ? "તૈયારી" : "Study",
      count: null,
    },
  ];

  return (
    <PageContainer lang={locale} className="flex flex-col gap-5">
      <PageHeader
        className="border-b-0 pb-0"
        title={
          initialData.userName
            ? gu
              ? `નમસ્તે, ${initialData.userName}`
              : `Welcome, ${initialData.userName}`
            : gu
              ? "ExamAhead હોમ"
              : "ExamAhead Home"
        }
        description={
          gu
            ? "નવા ડેશબોર્ડ માટે ReUI ફાઉન્ડેશન તૈયાર છે."
            : "Clean ReUI foundation prepared for the upcoming D+++ dashboard."
        }
      />

      <Alert>
        <AlertTitle>
          {gu ? "Phase 13.0 ReUI ફાઉન્ડેશન" : "Phase 13.0 ReUI Foundation"}
        </AlertTitle>
        <AlertDescription>
          {gu
            ? "જૂનું ડેશબોર્ડ UI દૂર કરવામાં આવ્યું છે. તમે નીચેના વિભાગોમાંથી ભરતી, અપડેટ્સ અને અભ્યાસ સામગ્રી ખોલી શકો છો."
            : "Legacy dashboard UI has been removed cleanly. Public recruitment, update, calendar, and study routes remain active below."}
        </AlertDescription>
      </Alert>

      <Frame>
        <FramePanel className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex items-center gap-2">
                  <Icon className="size-4 text-primary" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.count !== null ? (
                  <Badge variant="neutral" className="tabular-nums">
                    {item.count}
                  </Badge>
                ) : null}
              </Link>
            );
          })}
        </FramePanel>
      </Frame>
    </PageContainer>
  );
}
