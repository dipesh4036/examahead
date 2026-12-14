import type { Metadata } from "next";
import type { RawSearchParams } from "@/features/jobs/query";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Document Verification Updates" };

export default function DocVerificationUpdatesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <UpdatesFeedServer
      initialCategory="document-verification"
      searchParams={searchParams}
    />
  );
}
