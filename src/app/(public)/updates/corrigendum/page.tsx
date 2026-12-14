import type { Metadata } from "next";
import type { RawSearchParams } from "@/features/jobs/query";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Corrigendum Notices" };

export default function CorrigendumUpdatesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <UpdatesFeedServer
      initialCategory="corrigendum"
      searchParams={searchParams}
    />
  );
}
