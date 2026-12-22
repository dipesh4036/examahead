import * as React from "react";
import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@/lib/dal";
import { SyllabusDirectoryClient } from "@/features/preparation/components/syllabus-directory-client";
import { listFrontendSyllabiPaginated } from "@/server/repositories/recruitment-repository";

export const metadata: Metadata = {
  title: "Syllabus — ExamAhead",
  description:
    "Verified official exam syllabi, stage-wise marks, duration, negative marking, and subject topics for Gujarat government exams.",
};

async function SyllabusDirectoryContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; authority?: string }>;
}) {
  await requireAuthenticatedUser("/preparation/syllabus");
  const sp = await searchParams;
  const result = await listFrontendSyllabiPaginated({}, 50);

  return (
    <SyllabusDirectoryClient
      initialItems={result.items}
      initialQuery={sp.q ?? ""}
      initialAuthority={sp.authority ?? "all"}
    />
  );
}

export default function SyllabusPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; authority?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-4xl">
      <React.Suspense
        fallback={
          <div className="flex flex-col gap-4" aria-busy="true">
            <div className="h-9 w-56 rounded-md bg-muted" />
            <div className="h-11 w-full rounded-md bg-muted" />
            <div className="h-64 w-full rounded-lg border border-border bg-card" />
          </div>
        }
      >
        <SyllabusDirectoryContent searchParams={searchParams} />
      </React.Suspense>
    </main>
  );
}
