import * as React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Notice Details",
};

async function UpdateDetailsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <main>Update Details: {slug}</main>;
}

export default function UpdateDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <React.Suspense fallback={<main>Loading...</main>}>
      <UpdateDetailsContent params={params} />
    </React.Suspense>
  );
}
