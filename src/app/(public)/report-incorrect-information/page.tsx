import * as React from "react";
import type { Metadata } from "next";
import { ReportIssueForm } from "@/features/compliance/components/report-issue-form";

export const metadata: Metadata = {
  title: "Report Incorrect Information — ExamAhead",
  description:
    "Report incorrect recruitment details, broken official links, copyright complaints, or privacy requests.",
};

async function ReportPageContent({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const sp = await searchParams;
  return <ReportIssueForm initialSlug={sp.slug ?? ""} />;
}

export default function ReportIncorrectInformationPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Report Incorrect Information / ભૂલ અથવા ફરિયાદ નોંધાવો
        </h1>
        <p className="type-meta text-muted-foreground">
          Corrections, broken links, copyright takedowns, and privacy requests
        </p>
      </div>

      <React.Suspense
        fallback={
          <div className="h-64 w-full rounded-lg border border-border bg-card" />
        }
      >
        <ReportPageContent searchParams={searchParams} />
      </React.Suspense>
    </main>
  );
}
