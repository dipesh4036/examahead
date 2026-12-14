import type { Metadata } from "next";
import type { RawSearchParams } from "@/features/jobs/query";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Exam Schedule Updates" };

export default function ExamScheduleUpdatesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <UpdatesFeedServer
      initialCategory="exam-schedule"
      searchParams={searchParams}
    />
  );
}
