import type { Metadata } from "next";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Admit Card Updates" };

export default function AdmitCardUpdatesPage() {
  return <UpdatesFeedServer initialCategory="admit-cards" />;
}
