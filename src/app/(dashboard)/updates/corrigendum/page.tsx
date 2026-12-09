import type { Metadata } from "next";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";

export const metadata: Metadata = { title: "Corrigendum Notices" };

export default function CorrigendumUpdatesPage() {
  return <UpdatesFeedView initialCategory="corrigendum" />;
}
