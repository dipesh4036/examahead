import type { Metadata } from "next";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";

export const metadata: Metadata = { title: "Answer Key Updates" };

export default function AnswerKeyUpdatesPage() {
  return <UpdatesFeedView initialCategory="answer-keys" />;
}
