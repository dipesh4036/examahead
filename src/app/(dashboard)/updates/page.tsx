import type { Metadata } from "next";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = {
  title: "Latest Updates",
  description:
    "Gujarat government recruitment updates, admit cards, results, answer keys, and corrigenda.",
};

export default function UpdatesPage() {
  return <UpdatesFeedServer initialCategory="all" />;
}
