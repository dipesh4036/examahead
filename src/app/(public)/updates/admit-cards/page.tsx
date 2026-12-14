import type { Metadata } from "next";
import type { RawSearchParams } from "@/features/jobs/query";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Admit Card Updates" };

export default function AdmitCardUpdatesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <UpdatesFeedServer
      initialCategory="admit-cards"
      searchParams={searchParams}
    />
  );
}
