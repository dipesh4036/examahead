import type { Metadata } from "next";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Result Updates" };

export default function ResultUpdatesPage() {
  return <UpdatesFeedServer initialCategory="results" />;
}
