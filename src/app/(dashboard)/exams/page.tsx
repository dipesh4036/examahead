import type { Metadata } from "next";
import { ExamsDirectoryView } from "@/features/preparation/components/exams-directory-view";

export const metadata: Metadata = {
  title: "Exams",
  description:
    "Centralized Gujarat government examination hubs combining recruitment, syllabus, papers, and updates.",
};

export default function ExamsPage() {
  return <ExamsDirectoryView />;
}
