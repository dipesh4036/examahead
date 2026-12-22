import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronDown, ExternalLink } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { requireAuthenticatedUser } from "@/lib/dal";
import { getFrontendSyllabusBySlug } from "@/server/repositories/recruitment-repository";

function getSafeReturnHref(raw: string | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/preparation/syllabus";
  }
  return raw;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const syllabus = await getFrontendSyllabusBySlug(slug);
  if (!syllabus || syllabus.verificationStatus === "needs_review") {
    return { title: "Syllabus Not Found — ExamAhead" };
  }
  return {
    title: `${syllabus.examTitle} Syllabus — ExamAhead`,
    description: `${syllabus.authorityShort} official syllabus · Last verified ${syllabus.lastUpdatedLabel}`,
  };
}

async function SyllabusDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  await requireAuthenticatedUser(`/preparation/syllabus/${slug}`);
  const syllabus = await getFrontendSyllabusBySlug(slug);

  if (!syllabus || syllabus.verificationStatus === "needs_review") {
    notFound();
  }

  const returnHref = getSafeReturnHref(sp.returnTo);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <Link
          href={returnHref}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Syllabus</span>
        </Link>
      </div>

      {/* Overview Frame */}
      <Frame>
        <FrameHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{syllabus.authorityShort}</Badge>
            <Badge
              variant={
                syllabus.verificationStatus === "verified"
                  ? "success-light"
                  : "warning-light"
              }
            >
              {syllabus.verificationStatus === "verified"
                ? "Verified"
                : "Extracted"}
            </Badge>
            {syllabus.adNumber && syllabus.adNumber !== "N/A" ? (
              <span className="type-caption font-medium text-muted-foreground">
                Advt. {syllabus.adNumber}
              </span>
            ) : null}
          </div>
          <FrameTitle className="pt-1 break-words">
            {syllabus.examTitle}
          </FrameTitle>
          {syllabus.examTitleGu &&
          syllabus.examTitleGu !== syllabus.examTitle ? (
            <FrameDescription className="break-words">
              {syllabus.examTitleGu}
            </FrameDescription>
          ) : null}
        </FrameHeader>

        <FramePanel className="flex flex-col gap-4">
          <dl className="grid gap-3 border-b border-border pb-4 sm:grid-cols-2">
            <div>
              <dt className="type-caption text-muted-foreground">
                Last Verified
              </dt>
              <dd className="type-body font-medium tabular-nums">
                {syllabus.lastUpdatedLabel}
              </dd>
            </div>
            <div>
              <dt className="type-caption text-muted-foreground">
                Recruiting Board
              </dt>
              <dd className="type-body font-medium">
                {syllabus.authorityShort}
              </dd>
            </div>
            {syllabus.adNumber && syllabus.adNumber !== "N/A" ? (
              <div>
                <dt className="type-caption text-muted-foreground">
                  Advertisement No.
                </dt>
                <dd className="type-body font-medium tabular-nums">
                  {syllabus.adNumber}
                </dd>
              </div>
            ) : null}
          </dl>

          {syllabus.officialPdfUrl ? (
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={syllabus.officialPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 type-body font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span>Official Syllabus PDF</span>
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            </div>
          ) : null}
        </FramePanel>
      </Frame>

      {/* Stages & Expandable Subject Sections */}
      {syllabus.stages.length === 0 ? (
        <Frame>
          <FrameHeader>
            <FrameTitle>Exam Stages &amp; Subjects</FrameTitle>
            <FrameDescription>
              No verified stage or subject breakdown is available yet.
            </FrameDescription>
          </FrameHeader>
        </Frame>
      ) : (
        <div className="flex flex-col gap-6">
          {syllabus.stages.map((stage) => (
            <Frame key={stage.id}>
              <FrameHeader>
                <FrameTitle className="break-words">
                  {stage.stageName}
                </FrameTitle>
                {stage.stageNameGu && stage.stageNameGu !== stage.stageName ? (
                  <FrameDescription className="break-words">
                    {stage.stageNameGu}
                  </FrameDescription>
                ) : null}
                {(stage.totalMarks !== null ||
                  stage.duration !== null ||
                  stage.negativeMarking !== null) ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {stage.totalMarks !== null ? (
                      <Badge variant="primary-light">
                        <span className="tabular-nums">
                          {stage.totalMarks} Marks
                        </span>
                      </Badge>
                    ) : null}
                    {stage.duration !== null ? (
                      <Badge variant="secondary">
                        Duration: {stage.duration}
                      </Badge>
                    ) : null}
                    {stage.negativeMarking !== null ? (
                      <Badge variant="outline">
                        Negative marking: {stage.negativeMarking}
                      </Badge>
                    ) : null}
                  </div>
                ) : null}
              </FrameHeader>

              <FramePanel className="p-0">
                {stage.subjects.length === 0 ? (
                  <p className="p-4 type-body text-muted-foreground">
                    No verified subject breakdown available yet. Please refer to
                    the official syllabus PDF above.
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {stage.subjects.map((subject, idx) => (
                      <details
                        key={subject.id}
                        open={idx === 0}
                        className="group"
                      >
                        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="type-job-title break-words text-foreground">
                              {subject.name}
                            </span>
                            {subject.nameGu &&
                            subject.nameGu !== subject.name ? (
                              <span className="type-meta break-words text-muted-foreground">
                                {subject.nameGu}
                              </span>
                            ) : null}
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            {subject.marksWeight !== null ? (
                              <Badge variant="secondary">
                                <span className="tabular-nums">
                                  {subject.marksWeight} Marks
                                </span>
                              </Badge>
                            ) : null}
                            <Badge variant="outline">
                              <span className="tabular-nums">
                                {subject.topics.length}{" "}
                                {subject.topics.length === 1
                                  ? "topic"
                                  : "topics"}
                              </span>
                            </Badge>
                            <ChevronDown
                              className="size-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                              aria-hidden="true"
                            />
                          </div>
                        </summary>

                        <div className="border-t border-border bg-muted/20 px-4 py-3">
                          {subject.topics.length === 0 ? (
                            <p className="type-meta text-muted-foreground">
                              No verified topics listed for this subject yet.
                            </p>
                          ) : (
                            <ul className="flex flex-col gap-2 pl-4">
                              {subject.topics.map((topic) => (
                                <li
                                  key={topic.id}
                                  className="list-disc type-body break-words text-foreground"
                                >
                                  <span>{topic.title}</span>
                                  {topic.titleGu &&
                                  topic.titleGu !== topic.title ? (
                                    <span className="block type-meta break-words text-muted-foreground">
                                      {topic.titleGu}
                                    </span>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </details>
                    ))}
                  </div>
                )}
              </FramePanel>
            </Frame>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SyllabusDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return (
    <main className="w-full">
      <React.Suspense
        fallback={
          <div
            className="mx-auto flex w-full max-w-4xl flex-col gap-4"
            aria-busy="true"
          >
            <div className="h-11 w-36 rounded-md bg-muted" />
            <div className="h-48 w-full rounded-lg border border-border bg-card" />
            <div className="h-64 w-full rounded-lg border border-border bg-card" />
          </div>
        }
      >
        <SyllabusDetailContent params={params} searchParams={searchParams} />
      </React.Suspense>
    </main>
  );
}
