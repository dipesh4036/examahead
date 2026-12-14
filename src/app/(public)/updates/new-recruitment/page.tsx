import type { Metadata } from "next";
import type { RawSearchParams } from "@/features/jobs/query";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "New Recruitment Updates" };

export default function NewRecruitmentUpdatesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <UpdatesFeedServer
      initialCategory="new-recruitment"
      searchParams={searchParams}
    />
  );
}
