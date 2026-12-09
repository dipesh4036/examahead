import type { Metadata } from "next";
import { SyllabusLibraryView } from "@/features/preparation/components/syllabus-library-view";

export const metadata: Metadata = {
  title: "Syllabus Library",
  description:
    "Browse subject-wise and stage-wise syllabi for GPSC, GSSSB, and GPSSB examinations.",
};

export default function SyllabusLibraryPage() {
  return <SyllabusLibraryView />;
}
