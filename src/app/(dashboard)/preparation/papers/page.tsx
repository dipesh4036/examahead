import type { Metadata } from "next";
import { PapersLibraryView } from "@/features/preparation/components/papers-library-view";

export const metadata: Metadata = {
  title: "Previous Question Papers",
  description:
    "Searchable library of official Gujarat government exam question papers and answer keys.",
};

export default function PapersLibraryPage() {
  return <PapersLibraryView />;
}
