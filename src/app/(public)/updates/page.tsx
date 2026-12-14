import type { Metadata } from "next";
import type { RawSearchParams } from "@/features/jobs/query";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = {
  title: "Latest Updates",
  description:
    "Gujarat government recruitment updates, admit cards, results, answer keys, and corrigenda.",
};

export default function UpdatesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return <UpdatesFeedServer initialCategory="all" searchParams={searchParams} />;
}
