import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { ExamCalendarView } from "@/features/calendar/components/exam-calendar-view";
import { parseCalendarSearchParams } from "@/features/calendar/query";
import type { RawSearchParams } from "@/features/jobs/query";
import { getOptionalSessionUser } from "@/lib/dal";
import { getTodayIstIso } from "@/lib/dates";
import { listFrontendCalendarEventsFiltered } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Exam Calendar",
  description:
    "Interactive Gujarat government exam calendar with confirmed/tentative dates, clash detection, and .ics export.",
};

async function CalendarLoader({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const user = await getOptionalSessionUser();
  const todayIstIso = getTodayIstIso();
  const parsed = parseCalendarSearchParams(sp, todayIstIso);

  const res = await listFrontendCalendarEventsFiltered({
    authority: parsed.authority,
    eventType: parsed.type,
    trackedOnly: parsed.trackedOnly,
    userId: user?.id ?? null,
  });

  return (
    <ExamCalendarView
      initialEvents={res.events}
      todayIstIso={todayIstIso}
      isAuthenticated={Boolean(user)}
      requiresAuthForFilter={res.requiresAuthForFilter ?? null}
    />
  );
}

export default function ExamCalendarPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <CalendarLoader searchParams={searchParams} />
    </React.Suspense>
  );
}
