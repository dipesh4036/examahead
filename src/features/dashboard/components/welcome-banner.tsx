"use client";

import * as React from "react";
import Link from "next/link";
import { Briefcase, CalendarDays } from "lucide-react";
import { PageHeader } from "@/components/layout/primitives";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { formatIstDisplayDate, getTodayIstIso } from "@/lib/dates";

export function WelcomeBanner({
  userName,
  urgentCount = 0,
}: {
  userName?: string | null;
  urgentCount?: number;
}) {
  const { locale, profile } = useDashboard();
  const displayName = userName || profile.name || null;
  const todayIso = getTodayIstIso();
  const dateLabel = formatIstDisplayDate(todayIso, locale);

  const title = displayName
    ? locale === "gu"
      ? `ઝાંખી · ${displayName}`
      : `Overview · ${displayName}`
    : locale === "gu"
      ? "કાર્યસ્થળ ઝાંખી"
      : "Overview";

  const description =
    locale === "gu"
      ? `${dateLabel} (IST) — ${
          urgentCount > 0
            ? `${urgentCount} તાત્કાલિક અંતિમ તારીખો બાકી છે.`
            : "નવી ભરતીઓ, અપડેટ્સ અને તૈયારી એક નજરે."
        }`
      : `${dateLabel} (IST) — ${
          urgentCount > 0
            ? `${urgentCount} urgent deadline${urgentCount === 1 ? "" : "s"} closing soon.`
            : "Deadlines, eligibility overview, and official updates in one view."
        }`;

  return (
    <PageHeader
      title={title}
      description={description}
      actions={
        <>
          <Link
            href="/exams/calendar"
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-control-border/60 bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9"
          >
            <CalendarDays className="size-4" aria-hidden="true" />
            <span>{locale === "gu" ? "કેલેન્ડર" : "Calendar"}</span>
          </Link>
          <Link
            href="/jobs"
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9"
          >
            <Briefcase className="size-4" aria-hidden="true" />
            <span>{locale === "gu" ? "ભરતીઓ જુઓ" : "Discover Jobs"}</span>
          </Link>
        </>
      }
    />
  );
}
