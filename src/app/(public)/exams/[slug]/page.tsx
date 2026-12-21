import * as React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Exam Hub",
};

async function ExamHubContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <main>Exam Hub: {slug}</main>;
}

export default function ExamHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <ExamHubContent params={params} />
    </React.Suspense>
  );
}
