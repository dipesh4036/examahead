import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Calendar, FileSpreadsheet } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { requireAuthenticatedUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Exam Hub — ${slug}`,
    description: "Exam stages, syllabus overview, and official question papers.",
  };
}

async function ExamHubContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await requireAuthenticatedUser(`/exams/${slug}`);
  if (!isDatabaseConfigured()) {
    notFound();
  }

  const exam = await prisma.exam.findUnique({
    where: { slug },
    include: {
      authority: { select: { code: true, name: true } },
      stages: true,
      syllabi: { select: { id: true, slug: true, title: true } },
      questionPapers: { select: { id: true, year: true, stage: true, subject: true }, take: 10 },
    },
  });

  if (!exam || isSourceRestrictedFromPublicApi(exam.authority.code)) {
    notFound();
  }

  return (
    <PageContainer>
      <div className="space-y-6 py-6">
        <Link
          href="/exams"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>All Exams</span>
        </Link>

        <Frame>
          <FrameHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary-light">{exam.authority.code}</Badge>
              <Badge variant="outline">Exam Hub</Badge>
            </div>
            <FrameTitle>{exam.title}</FrameTitle>
            <FrameDescription>{exam.authority.name}</FrameDescription>
          </FrameHeader>
          <FramePanel className="space-y-4">
            {exam.overview ? (
              <p className="text-sm text-muted-foreground">{exam.overview}</p>
            ) : null}

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-foreground">
                Selection Stages ({exam.stages.length})
              </h2>
              {exam.stages.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Stages are not yet specified for this exam.
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-md border border-border">
                  {exam.stages.map((stage, idx) => (
                    <li
                      key={stage.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm"
                    >
                      <span className="font-medium text-foreground">
                        {idx + 1}. {stage.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {[
                          stage.totalMarks ? `${stage.totalMarks} marks` : null,
                          stage.duration ?? null,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Pattern in notification"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              {exam.syllabi[0] ? (
                <Link
                  href={`/preparation/syllabus/${exam.syllabi[0].slug}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>View Syllabus</span>
                </Link>
              ) : null}
              <Link
                href="/preparation/papers"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/60"
              >
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                <span>Previous Papers ({exam.questionPapers.length})</span>
              </Link>
              <Link
                href="/exams/calendar"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/60"
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                <span>Exam Calendar</span>
              </Link>
            </div>
          </FramePanel>
        </Frame>
      </div>
    </PageContainer>
  );
}

export default function ExamHubDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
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
      <ExamHubContent params={params} />
    </React.Suspense>
  );
}
