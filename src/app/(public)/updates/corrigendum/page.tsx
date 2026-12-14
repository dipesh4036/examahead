import type { Metadata } from "next";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Corrigendum Updates" };

export default function CorrigendumUpdatesPage() {
  return <UpdatesFeedServer initialCategory="corrigendum" />;
}
