import type { Metadata } from "next";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Exam Schedule Updates" };

export default function ExamScheduleUpdatesPage() {
  return <UpdatesFeedServer initialCategory="exam-schedule" />;
}
