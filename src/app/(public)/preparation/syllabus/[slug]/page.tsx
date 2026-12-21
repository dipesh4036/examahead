import * as React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Syllabus Details",
};

async function SyllabusDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <main>Syllabus Details: {slug}</main>;
}

export default function SyllabusDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <SyllabusDetailContent params={params} />
    </React.Suspense>
  );
}
