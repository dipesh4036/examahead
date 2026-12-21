import * as React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Job Details",
};

async function JobDetailsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <main>Job Details: {slug}</main>;
}

export default function JobDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <JobDetailsContent params={params} />
    </React.Suspense>
  );
}
