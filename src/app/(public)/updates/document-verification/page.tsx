import type { Metadata } from "next";
import { UpdatesFeedServer } from "@/features/updates/components/updates-feed-server";

export const metadata: Metadata = { title: "Document Verification Updates" };

export default function DocumentVerificationUpdatesPage() {
  return <UpdatesFeedServer initialCategory="document-verification" />;
}
