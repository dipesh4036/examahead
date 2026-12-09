import type { Metadata } from "next";
import { UpdatesFeedView } from "@/features/updates/components/updates-feed-view";

export const metadata: Metadata = { title: "Document Verification Updates" };

export default function DocVerificationUpdatesPage() {
  return <UpdatesFeedView initialCategory="document-verification" />;
}
