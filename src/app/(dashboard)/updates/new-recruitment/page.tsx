import type { Metadata } from "next";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "New Recruitment Updates" };

export default function NewRecruitmentUpdatesPage() {
  return <UpdatesFeedServer initialCategory="new-recruitment" />;
}
