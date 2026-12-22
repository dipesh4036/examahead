"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ExternalLink, FileText, Search, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import type { ExamSyllabus } from "@/features/preparation/types";

const AUTHORITIES = [
  { value: "all", label: "All Boards" },
  { value: "GPSC", label: "GPSC" },
  { value: "GSSSB", label: "GSSSB" },
  { value: "GPSSB", label: "GPSSB" },
  { value: "GHC", label: "Gujarat High Court" },
  { value: "GPRB", label: "GPRB" },
] as const;

interface SyllabusDirectoryClientProps {
  initialItems: ExamSyllabus[];
  initialQuery?: string;
  initialAuthority?: string;
}

export function SyllabusDirectoryClient({
  initialItems,
  initialQuery = "",
  initialAuthority = "all",
}: SyllabusDirectoryClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = React.useState(initialQuery);
  const [authority, setAuthority] = React.useState(initialAuthority || "all");

  const updateUrl = React.useCallback(
    (next: { q?: string; authority?: string }) => {
      const params = new URLSearchParams(searchParams.toString());
      const qVal = next.q ?? query;
      const authVal = next.authority ?? authority;

      if (qVal.trim()) params.set("q", qVal.trim());
      else params.delete("q");

      if (authVal && authVal !== "all") params.set("authority", authVal);
      else params.delete("authority");

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [authority, pathname, query, router, searchParams],
  );

  const filteredItems = React.useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return initialItems
      .filter((item) => item.verificationStatus !== "needs_review")
      .filter((item) =>
        authority === "all" ? true : item.authorityShort === authority,
      )
      .filter((item) => {
        if (!qLower) return true;
        const matchesMeta =
          item.examTitle.toLowerCase().includes(qLower) ||
          item.examTitleGu.toLowerCase().includes(qLower) ||
          item.authorityShort.toLowerCase().includes(qLower) ||
          item.adNumber.toLowerCase().includes(qLower);

        if (matchesMeta) return true;

        return item.stages.some(
          (stage) =>
            stage.stageName.toLowerCase().includes(qLower) ||
            stage.stageNameGu.toLowerCase().includes(qLower) ||
            stage.subjects.some(
              (sub) =>
                sub.name.toLowerCase().includes(qLower) ||
                sub.nameGu.toLowerCase().includes(qLower),
            ),
        );
      });
  }, [authority, initialItems, query]);

  const currentQueryString = React.useMemo(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (authority !== "all") params.set("authority", authority);
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [authority, pathname, query]);

  const handleReset = () => {
    setQuery("");
    setAuthority("all");
    updateUrl({ q: "", authority: "all" });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Exam Syllabus / અભ્યાસક્રમ
        </h1>
        <p className="type-meta text-muted-foreground">
          Verified official syllabus structures, stage-wise marks, and subject
          topics for Gujarat government exams.
        </p>
      </div>

      {/* Search by exam, post, and board + Board filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search syllabus by exam, post, board, or advertisement number"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              updateUrl({ q: val });
            }}
            placeholder="Search by exam, post, board, or Advt. No..."
            className="min-h-11 w-full rounded-md border border-input bg-card pr-11 pl-9 type-body text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                updateUrl({ q: "" });
              }}
              className="absolute top-1/2 right-0 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <select
          aria-label="Filter by recruiting board"
          value={authority}
          onChange={(e) => {
            const val = e.target.value;
            setAuthority(val);
            updateUrl({ authority: val });
          }}
          className="min-h-11 w-full rounded-md border border-input bg-card px-3 type-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-52"
        >
          {AUTHORITIES.map((auth) => (
            <option key={auth.value} value={auth.value}>
              {auth.label}
            </option>
          ))}
        </select>
      </div>

      {/* Results */}
      {filteredItems.length === 0 ? (
        <Frame>
          <FrameHeader>
            <FrameTitle>No matching syllabus found</FrameTitle>
            <FrameDescription>
              Try clearing your search or selecting another recruiting board.
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-hover"
            >
              Reset filters
            </button>
          </FramePanel>
        </Frame>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="type-meta text-muted-foreground tabular-nums">
            Showing {filteredItems.length}{" "}
            {filteredItems.length === 1 ? "syllabus" : "syllabi"}
          </p>

          <Frame>
            <FramePanel className="p-0">
              <ul className="divide-y divide-border">
                {filteredItems.map((item) => {
                  const detailHref = `/preparation/syllabus/${item.slug}?returnTo=${encodeURIComponent(currentQueryString)}`;
                  const totalSubjects = item.stages.reduce(
                    (acc, st) => acc + st.subjects.length,
                    0,
                  );

                  return (
                    <li
                      key={item.id}
                      className="flex flex-col gap-3 p-4"
                    >
                      {/* Top meta row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{item.authorityShort}</Badge>
                          <Badge
                            variant={
                              item.verificationStatus === "verified"
                                ? "success-light"
                                : "warning-light"
                            }
                          >
                            {item.verificationStatus === "verified"
                              ? "Verified"
                              : "Extracted"}
                          </Badge>
                          {item.adNumber && item.adNumber !== "N/A" ? (
                            <span className="type-caption font-medium text-muted-foreground">
                              Advt. {item.adNumber}
                            </span>
                          ) : null}
                        </div>
                        <span className="type-caption text-muted-foreground tabular-nums">
                          Last verified: {item.lastUpdatedLabel}
                        </span>
                      </div>

                      {/* Exam Title (EN & GU) */}
                      <div className="flex flex-col gap-0.5">
                        <Link
                          href={detailHref}
                          className="type-job-title break-words font-semibold text-foreground transition-colors hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          {item.examTitle}
                        </Link>
                        {item.examTitleGu &&
                        item.examTitleGu !== item.examTitle ? (
                          <p className="type-body break-words text-muted-foreground">
                            {item.examTitleGu}
                          </p>
                        ) : null}
                      </div>

                      {/* Stage & non-null marks/duration/negative marking */}
                      {item.stages.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {item.stages.map((stage) => (
                            <React.Fragment key={stage.id}>
                              <Badge variant="secondary">
                                {stage.stageName}
                              </Badge>
                              {stage.totalMarks !== null ? (
                                <Badge variant="primary-light">
                                  <span className="tabular-nums">
                                    {stage.totalMarks} Marks
                                  </span>
                                </Badge>
                              ) : null}
                              {stage.duration !== null ? (
                                <Badge variant="outline">
                                  {stage.duration}
                                </Badge>
                              ) : null}
                              {stage.negativeMarking !== null ? (
                                <Badge variant="outline">
                                  Neg: {stage.negativeMarking}
                                </Badge>
                              ) : null}
                            </React.Fragment>
                          ))}
                        </div>
                      ) : null}

                      {/* Expandable Subject Preview */}
                      {totalSubjects > 0 ? (
                        <details className="group rounded-md border border-border bg-muted/30">
                          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 type-meta font-medium text-foreground transition-colors hover:bg-hover [&::-webkit-details-marker]:hidden">
                            <span className="tabular-nums">
                              Subjects &amp; Topics ({totalSubjects})
                            </span>
                            <ChevronDown
                              className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                              aria-hidden="true"
                            />
                          </summary>
                          <div className="flex flex-col gap-3 border-t border-border px-3 py-3">
                            {item.stages.map((stage) =>
                              stage.subjects.map((subject) => (
                                <div
                                  key={subject.id}
                                  className="flex flex-col gap-1"
                                >
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="type-body font-medium break-words text-foreground">
                                      {subject.name}
                                    </span>
                                    {subject.nameGu &&
                                    subject.nameGu !== subject.name ? (
                                      <span className="type-meta break-words text-muted-foreground">
                                        ({subject.nameGu})
                                      </span>
                                    ) : null}
                                    {subject.marksWeight !== null ? (
                                      <Badge variant="secondary">
                                        <span className="tabular-nums">
                                          {subject.marksWeight} Marks
                                        </span>
                                      </Badge>
                                    ) : null}
                                  </div>
                                  {subject.topics.length > 0 ? (
                                    <ul className="flex flex-col gap-1 pl-4 type-meta text-muted-foreground">
                                      {subject.topics.map((topic) => (
                                        <li
                                          key={topic.id}
                                          className="list-disc break-words"
                                        >
                                          <span className="text-foreground">
                                            {topic.title}
                                          </span>
                                          {topic.titleGu &&
                                          topic.titleGu !== topic.title ? (
                                            <span className="text-muted-foreground">
                                              {" "}
                                              — {topic.titleGu}
                                            </span>
                                          ) : null}
                                        </li>
                                      ))}
                                    </ul>
                                  ) : null}
                                </div>
                              )),
                            )}
                          </div>
                        </details>
                      ) : null}

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Link
                          href={detailHref}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          <FileText className="size-4" aria-hidden="true" />
                          <span>View full syllabus</span>
                        </Link>

                        {item.officialPdfUrl ? (
                          <a
                            href={item.officialPdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1.5 type-meta font-medium text-primary transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            <span>Official Syllabus PDF</span>
                            <ExternalLink
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          </a>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </FramePanel>
          </Frame>
        </div>
      )}
    </div>
  );
}
