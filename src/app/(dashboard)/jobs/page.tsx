import * as React from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/state-panels";
import { JobDiscoveryView } from "@/features/jobs/components/job-discovery-view";

export const metadata: Metadata = {
  title: "Discover Jobs",
  description:
    "Browse and filter Gujarat government recruitment notifications across GPSC, GSSSB, GPSSB, and state boards.",
};

export default function JobsPage() {
  return (
    <React.Suspense fallback={<LoadingState />}>
      <JobDiscoveryView />
    </React.Suspense>
  );
}
