import type { Metadata } from "next";
import { ExamCalendarView } from "@/features/calendar/components/exam-calendar-view";

export const metadata: Metadata = {
  title: "Exam Calendar",
  description:
    "Interactive Gujarat government exam calendar with confirmed/tentative dates, clash detection, and .ics export.",
};

export default function ExamCalendarPage() {
  return <ExamCalendarView />;
}
