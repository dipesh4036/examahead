import type { Metadata } from "next";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";

export const metadata: Metadata = {
  title: "Latest Updates",
  description:
    "Gujarat government recruitment updates, admit cards, results, answer keys, and corrigenda.",
};

export default function UpdatesPage() {
  return <UpdatesFeedView initialCategory="all" />;
}
