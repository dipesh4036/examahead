import type { Metadata } from "next";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";

export const metadata: Metadata = { title: "Result Updates" };

export default function ResultUpdatesPage() {
  return <UpdatesFeedView initialCategory="results" />;
}
