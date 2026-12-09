import type { Metadata } from "next";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";

export const metadata: Metadata = { title: "Admit Card Updates" };

export default function AdmitCardUpdatesPage() {
  return <UpdatesFeedView initialCategory="admit-cards" />;
}
