import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { ExamCalendarView } from "@/features/calendar/components/exam-calendar-view";
import { listFrontendCalendarEvents } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Exam Calendar",
  description:
    "Interactive Gujarat government exam calendar with confirmed/tentative dates, clash detection, and .ics export.",
};

async function CalendarLoader() {
  const events = await listFrontendCalendarEvents();
  return <ExamCalendarView initialEvents={events} />;
}

export default function ExamCalendarPage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <CalendarLoader />
    </React.Suspense>
  );
}
