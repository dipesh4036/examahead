import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UpdateDetailsView } from "@/features/updates/components/update-details-view";
import { MOCK_UPDATES_FULL } from "@/features/updates/data/mock-updates";

export function generateStaticParams() {
  return MOCK_UPDATES_FULL.map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = MOCK_UPDATES_FULL.find((u) => u.slug === slug);
  if (!item) return { title: "Update Not Found" };
  return {
    title: `${item.title} (${item.authorityShort})`,
    description: item.shortDescription,
  };
}

export default async function UpdateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = MOCK_UPDATES_FULL.find((u) => u.slug === slug);

  if (!item) {
    notFound();
  }

  return <UpdateDetailsView update={item} />;
}
