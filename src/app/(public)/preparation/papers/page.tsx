import * as React from "react";
import type { Metadata } from "next";
import { Frame, FramePanel } from "@/components/reui/frame";
import { requireAuthenticatedUser } from "@/lib/dal";
import { PapersDirectoryClient } from "@/features/preparation/components/papers-directory-client";
import { listFrontendQuestionPapersPaginated } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Previous Papers — ExamAhead",
  description:
    "Browse official Gujarat government exam previous question papers and published answer keys across GPSC, GSSSB, GPSSB, GHC, and GPRB.",
};

async function PreviousPapersContent({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    authority?: string;
    year?: string;
    lang?: string;
  }>;
}) {
  await requireAuthenticatedUser("/preparation/papers");
  const sp = await searchParams;
  const result = await listFrontendQuestionPapersPaginated({}, 100);

  return (
    <PapersDirectoryClient
      initialItems={result.items}
      availableYears={result.availableYears}
      initialQuery={sp.q ?? ""}
      initialAuthority={sp.authority ?? "all"}
      initialYear={sp.year ?? "all"}
      initialLanguage={sp.lang ?? "all"}
    />
  );
}

function PapersDirectoryFallback() {
  return (
    <Frame aria-busy="true" aria-label="Loading previous papers">
      <FramePanel className="flex flex-col gap-4">
        <div className="h-8 w-56 rounded-md bg-muted" />
        <div className="h-11 w-full rounded-md bg-muted" />
        <div className="h-24 w-full rounded-md bg-muted" />
        <div className="h-24 w-full rounded-md bg-muted" />
      </FramePanel>
    </Frame>
  );
}

export default function PreviousPapersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    authority?: string;
    year?: string;
    lang?: string;
  }>;
}) {
  return (
    <main className="mx-auto w-full max-w-5xl min-w-0">
      <React.Suspense fallback={<PapersDirectoryFallback />}>
        <PreviousPapersContent searchParams={searchParams} />
      </React.Suspense>
    </main>
  );
}
