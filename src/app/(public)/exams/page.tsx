import * as React from "react";
import type { Metadata } from "next";
import { Frame, FramePanel } from "@/components/reui/frame";
import { ExamsDirectoryClient } from "@/features/preparation/components/exams-directory-client";
import { requireAuthenticatedUser } from "@/lib/dal";
import { listFrontendExamHubsPaginated } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Exams — ExamAhead",
  description:
    "Gujarat government exam directory: upcoming and completed exam dates, selection stages, exam patterns, syllabi, and official notifications.",
};

async function ExamsDirectoryContent() {
  await requireAuthenticatedUser("/exams");
  const result = await listFrontendExamHubsPaginated({}, 50);

  return <ExamsDirectoryClient items={result.items} total={result.total} />;
}

function ExamsDirectorySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading exams directory"
      className="flex min-w-0 flex-col gap-6"
    >
      <div className="flex flex-col gap-2">
        <div className="h-9 w-56 rounded-md bg-muted" />
        <div className="h-5 w-80 max-w-full rounded-md bg-muted" />
      </div>

      <Frame spacing="default">
        <FramePanel className="flex flex-col gap-4">
          <div className="h-11 w-full rounded-md bg-muted" />
          <div className="h-11 w-full rounded-md bg-muted" />
        </FramePanel>
      </Frame>

      <div className="flex flex-col gap-4">
        <Frame spacing="default">
          <FramePanel className="h-44 bg-muted/40" />
        </Frame>
        <Frame spacing="default">
          <FramePanel className="h-44 bg-muted/40" />
        </Frame>
      </div>
    </div>
  );
}

export default function ExamsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl">
      <React.Suspense fallback={<ExamsDirectorySkeleton />}>
        <ExamsDirectoryContent />
      </React.Suspense>
    </main>
  );
}
