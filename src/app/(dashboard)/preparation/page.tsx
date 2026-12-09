import type { Metadata } from "next";
import { PreparationOverviewView } from "@/features/preparation/components/preparation-overview-view";

export const metadata: Metadata = {
  title: "Preparation",
  description:
    "Personalized exam preparation dashboard with prioritized Gujarat exams, syllabi, and previous question papers.",
};

export default function PreparationPage() {
  return <PreparationOverviewView />;
}
