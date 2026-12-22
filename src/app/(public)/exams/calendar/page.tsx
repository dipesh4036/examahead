import * as React from "react";
import type { Metadata } from "next";
import { ExamCalendarClient } from "@/features/calendar/components/exam-calendar-client";
import { requireAuthenticatedUser } from "@/lib/dal";
import { getTodayIstIso } from "@/lib/dates";
import { listFrontendCalendarEventsFiltered } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Exam Calendar — ExamAhead",
  description:
    "Gujarat government exam calendar in Asia/Kolkata (IST): application deadlines, fee deadlines, exam dates, interviews, and results.",
};

async function CalendarContent({
  searchParams,
}: {
  searchParams: Promise<{
    month?: string;
    date?: string;
    authority?: string;
    type?: string;
    view?: string;
  }>;
}) {
  await requireAuthenticatedUser("/exams/calendar");
  const sp = await searchParams;
  const todayIstIso = getTodayIstIso();
  const initialMonth =
    sp.month && /^\d{4}-\d{2}$/.test(sp.month)
      ? sp.month
      : todayIstIso.slice(0, 7);
  const initialDate =
    sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayIstIso;

  const result = await listFrontendCalendarEventsFiltered();

  return (
    <ExamCalendarClient
      initialEvents={result.events}
      todayIstIso={todayIstIso}
      initialMonth={initialMonth}
      initialDate={initialDate}
      initialAuthority={sp.authority ?? "all"}
      initialEventType={sp.type ?? "all"}
      initialView={sp.view === "list" ? "list" : "month"}
    />
  );
}

export default function ExamCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{
    month?: string;
    date?: string;
    authority?: string;
    type?: string;
    view?: string;
  }>;
}) {
  return (
    <main className="mx-auto w-full max-w-5xl">
      <React.Suspense
        fallback={
          <div className="flex flex-col gap-4">
            <div className="h-9 w-56 rounded-md bg-muted" />
            <div className="h-11 w-full rounded-md bg-muted" />
            <div className="h-80 w-full rounded-lg border border-border bg-card" />
          </div>
        }
      >
        <CalendarContent searchParams={searchParams} />
      </React.Suspense>
    </main>
  );
}
