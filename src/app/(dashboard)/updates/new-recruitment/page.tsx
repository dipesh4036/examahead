import type { Metadata } from "next";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";

export const metadata: Metadata = { title: "New Recruitment Updates" };

export default function NewRecruitmentUpdatesPage() {
  return <UpdatesFeedView initialCategory="new-recruitment" />;
}
