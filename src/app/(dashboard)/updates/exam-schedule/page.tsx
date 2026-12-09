import type { Metadata } from "next";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";

export const metadata: Metadata = { title: "Exam Schedule Updates" };

export default function ExamScheduleUpdatesPage() {
  return <UpdatesFeedView initialCategory="exam-schedule" />;
}
