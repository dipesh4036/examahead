import * as React from "react";
import type { Metadata } from "next";
import { ProtectedGate } from "@/components/shared/protected-gate";
import { LoadingState } from "@/components/shared/state-panels";
import { ApplicationsView } from "@/features/workspace/components/applications-view";
import { getOptionalSessionUser } from "@/lib/dal";
import { listUserApplicationResources } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "My Applications",
  description: "Personal recruitment application tracker with table and Kanban views.",
};

async function ApplicationsLoader() {
  const user = await getOptionalSessionUser();
  const { jobs, examHubs } = user
    ? await listUserApplicationResources(user.id)
    : { jobs: [], examHubs: [] };
  return <ApplicationsView jobs={jobs} examHubs={examHubs} />;
}

export default function MyApplicationsPage() {
  return (
    <ProtectedGate callbackPath="/me/applications">
      <React.Suspense fallback={<LoadingState />}>
        <ApplicationsLoader />
      </React.Suspense>
    </ProtectedGate>
  );
}
