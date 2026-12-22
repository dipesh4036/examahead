import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAuthenticatedUser } from "@/lib/dal";
import {
  BookOpen,
  Calendar,
  FileSpreadsheet,
  FolderLock,
  GraduationCap,
} from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

export const metadata: Metadata = {
  title: "Study & Preparation",
  description:
    "Official syllabus, previous question papers, exam hubs, and exam calendar for Gujarat government recruitments.",
};

const STUDY_LINKS = [
  {
    href: "/exams",
    title: "Exam Hubs",
    titleGu: "પરીક્ષા કેન્દ્ર",
    description: "Upcoming & completed Gujarat recruitment exams, stages, and reminders.",
    icon: GraduationCap,
  },
  {
    href: "/preparation/syllabus",
    title: "Official Syllabus",
    titleGu: "અભ્યાસક્રમ",
    description: "Subject-wise topics, marks distribution, and official syllabus links.",
    icon: BookOpen,
  },
  {
    href: "/preparation/papers",
    title: "Previous Question Papers",
    titleGu: "જૂના પ્રશ્નપત્રો",
    description: "Official question papers and final answer keys by board and year.",
    icon: FileSpreadsheet,
  },
  {
    href: "/exams/calendar",
    title: "Exam Calendar",
    titleGu: "પરીક્ષા કેલેન્ડર",
    description: "Application deadlines, fee dates, and exam schedules in IST.",
    icon: Calendar,
  },
  {
    href: "/preparation/materials",
    title: "Community Study Materials",
    titleGu: "સ્ટડી મટિરિયલ્સ",
    description: "Moderated notes and student-shared PDFs (requires sign-in).",
    icon: FolderLock,
  },
] as const;

async function PreparationContent() {
  await requireAuthenticatedUser("/preparation");
  return (
    <PageContainer>
      <div className="space-y-6 py-6">
        <div className="space-y-1">
          <Badge variant="primary-light">Preparation Hub</Badge>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Study &amp; Exam Preparation
          </h1>
          <p className="text-sm text-muted-foreground">
            Verified Gujarat exam syllabi, official question papers, and schedule
            resources. / ગુજરાત ભરતી પરીક્ષાની તૈયારી માટે અભ્યાસક્રમ અને જૂના પ્રશ્નપત્રો.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STUDY_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Frame className="h-full transition-colors group-hover:border-primary/50">
                  <FrameHeader>
                    <div className="flex items-center gap-2 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span className="text-xs font-medium">{item.titleGu}</span>
                    </div>
                    <FrameTitle>{item.title}</FrameTitle>
                    <FrameDescription>{item.description}</FrameDescription>
                  </FrameHeader>
                  <FramePanel className="pt-0">
                    <span className="text-xs font-semibold text-primary group-hover:underline">
                      Open section →
                    </span>
                  </FramePanel>
                </Frame>
              </Link>
            );
          })}
        </div>
      </div>
    </PageContainer>
  );
}

export default function PreparationPage() {
  return (
    <React.Suspense
      fallback={
        <PageContainer>
          <div className="py-6">
            <div className="h-64 animate-pulse rounded-lg border border-border bg-muted/40" />
          </div>
        </PageContainer>
      }
    >
      <PreparationContent />
    </React.Suspense>
  );
}
