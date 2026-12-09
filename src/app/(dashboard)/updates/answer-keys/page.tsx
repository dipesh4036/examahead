import type { Metadata } from "next";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Answer Key Updates" };

export default function AnswerKeyUpdatesPage() {
  return <UpdatesFeedServer initialCategory="answer-keys" />;
}
