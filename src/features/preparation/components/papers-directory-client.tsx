"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, FileText, RotateCcw, Search, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import type { QuestionPaper } from "@/features/preparation/types";

type LanguageFilter = "all" | "gu" | "en";
type InferredLanguage = "gu" | "en" | "both" | "unknown";

const BOARD_OPTIONS = [
  { value: "all", label: "All Boards" },
  { value: "GPSC", label: "GPSC" },
  { value: "GSSSB", label: "GSSSB" },
  { value: "GPSSB", label: "GPSSB" },
  { value: "GHC", label: "GHC" },
  { value: "GPRB", label: "GPRB" },
] as const;

const LANGUAGE_OPTIONS: ReadonlyArray<{ value: LanguageFilter; label: string }> = [
  { value: "all", label: "All Languages" },
  { value: "gu", label: "Gujarati" },
  { value: "en", label: "English" },
];

const GUJARATI_SCRIPT_RE = /[\u0A80-\u0AFF]/;
const GUJARATI_WORD_RE = /\bgujarati\b|ગુજરાતી/i;
const ENGLISH_WORD_RE = /\benglish\b|અંગ્રેજી/i;

/**
 * Infers paper language from explicit subject/stage/examName cues without fabricating.
 * Note: `examNameGu` is a localized title field present on most records, so we only
 * check `subject`, `stage`, and `examName` for language signals.
 */
function inferPaperLanguage(paper: QuestionPaper): InferredLanguage {
  const signalText = `${paper.subject} ${paper.stage} ${paper.examName}`;
  const hasGu =
    GUJARATI_SCRIPT_RE.test(paper.subject) ||
    GUJARATI_SCRIPT_RE.test(paper.examName) ||
    GUJARATI_WORD_RE.test(signalText);
  const hasEn = ENGLISH_WORD_RE.test(signalText);

  if (hasGu && hasEn) return "both";
  if (hasGu) return "gu";
  if (hasEn) return "en";
  return "unknown";
}

function getLanguageBadgeLabel(lang: InferredLanguage): string | null {
  if (lang === "gu") return "Gujarati";
  if (lang === "en") return "English";
  if (lang === "both") return "Gujarati / English";
  return null;
}

interface PapersDirectoryClientProps {
  initialItems: QuestionPaper[];
  availableYears: number[];
  initialQuery?: string;
  initialAuthority?: string;
  initialYear?: string;
  initialLanguage?: string;
}

export function PapersDirectoryClient({
  initialItems,
  availableYears,
  initialQuery = "",
  initialAuthority = "all",
  initialYear = "all",
  initialLanguage = "all",
}: PapersDirectoryClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const normalizedInitialLang: LanguageFilter =
    initialLanguage === "gu" || initialLanguage === "en" ? initialLanguage : "all";

  const [query, setQuery] = React.useState(initialQuery);
  const [authority, setAuthority] = React.useState(initialAuthority || "all");
  const [year, setYear] = React.useState(initialYear || "all");
  const [language, setLanguage] = React.useState<LanguageFilter>(normalizedInitialLang);

  const years = React.useMemo(() => {
    const unique = Array.from(new Set(availableYears)).sort((a, b) => b - a);
    return unique;
  }, [availableYears]);

  const updateUrl = React.useCallback(
    (next: {
      q?: string;
      authority?: string;
      year?: string;
      lang?: LanguageFilter;
    }) => {
      const params = new URLSearchParams(searchParams.toString());
      const qVal = next.q ?? query;
      const authVal = next.authority ?? authority;
      const yearVal = next.year ?? year;
      const langVal = next.lang ?? language;

      if (qVal.trim()) params.set("q", qVal.trim());
      else params.delete("q");

      if (authVal && authVal !== "all") params.set("authority", authVal);
      else params.delete("authority");

      if (yearVal && yearVal !== "all") params.set("year", yearVal);
      else params.delete("year");

      if (langVal && langVal !== "all") params.set("lang", langVal);
      else params.delete("lang");

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [authority, language, pathname, query, router, searchParams, year],
  );

  const handleResetFilters = React.useCallback(() => {
    setQuery("");
    setAuthority("all");
    setYear("all");
    setLanguage("all");
    updateUrl({ q: "", authority: "all", year: "all", lang: "all" });
  }, [updateUrl]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    authority !== "all" ||
    year !== "all" ||
    language !== "all";

  const filteredItems = React.useMemo(() => {
    const qLower = query.trim().toLowerCase();

    return initialItems.filter((paper) => {
      if (authority !== "all" && paper.authorityShort !== authority) {
        return false;
      }

      if (year !== "all" && String(paper.year) !== year) {
        return false;
      }

      if (language !== "all") {
        const inferred = inferPaperLanguage(paper);
        if (inferred !== language && inferred !== "both") {
          return false;
        }
      }

      if (!qLower) return true;

      return (
        paper.examName.toLowerCase().includes(qLower) ||
        paper.examNameGu.toLowerCase().includes(qLower) ||
        paper.authorityShort.toLowerCase().includes(qLower) ||
        paper.subject.toLowerCase().includes(qLower) ||
        paper.stage.toLowerCase().includes(qLower) ||
        String(paper.year).includes(qLower)
      );
    });
  }, [authority, initialItems, language, query, year]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Previous Question Papers
        </h1>
        <p className="type-meta text-muted-foreground">
          Direct links to official Gujarat government exam question papers and published answer keys.
        </p>
      </div>

      <Frame>
        <FrameHeader>
          <FrameTitle>Search &amp; Filters</FrameTitle>
          <FrameDescription>
            Filter by exam, year, board, subject, or paper language.
          </FrameDescription>
        </FrameHeader>

        <FramePanel className="flex flex-col gap-4">
          <div className="relative min-w-0">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                updateUrl({ q: next });
              }}
              placeholder="Search by exam, year, board, or subject..."
              aria-label="Search previous question papers by exam, year, board, or subject"
              className="min-h-11 w-full min-w-0 rounded-md border border-input bg-card py-2 pr-11 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  updateUrl({ q: "" });
                }}
                aria-label="Clear search"
                className="absolute top-1/2 right-1 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Board
              </span>
              <div
                role="group"
                aria-label="Filter by board"
                className="flex flex-wrap gap-2"
              >
                {BOARD_OPTIONS.map((opt) => {
                  const active = authority === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setAuthority(opt.value);
                        updateUrl({ authority: opt.value });
                      }}
                      className={
                        active
                          ? "inline-flex min-h-11 items-center rounded-md border border-primary bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                          : "inline-flex min-h-11 items-center rounded-md border border-input bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
                      }
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {years.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Year
                </span>
                <div
                  role="group"
                  aria-label="Filter by year"
                  className="flex flex-wrap gap-2"
                >
                  <button
                    type="button"
                    aria-pressed={year === "all"}
                    onClick={() => {
                      setYear("all");
                      updateUrl({ year: "all" });
                    }}
                    className={
                      year === "all"
                        ? "inline-flex min-h-11 items-center rounded-md border border-primary bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                        : "inline-flex min-h-11 items-center rounded-md border border-input bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
                    }
                  >
                    All Years
                  </button>
                  {years.map((y) => {
                    const yearStr = String(y);
                    const active = year === yearStr;
                    return (
                      <button
                        key={yearStr}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setYear(yearStr);
                          updateUrl({ year: yearStr });
                        }}
                        className={
                          active
                            ? "inline-flex min-h-11 items-center rounded-md border border-primary bg-primary px-3 py-2 text-xs font-medium text-primary-foreground tabular-nums transition-colors hover:bg-primary-hover"
                            : "inline-flex min-h-11 items-center rounded-md border border-input bg-card px-3 py-2 text-xs font-medium text-foreground tabular-nums transition-colors hover:bg-hover active:bg-active"
                        }
                      >
                        {yearStr}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Language
              </span>
              <div
                role="group"
                aria-label="Filter by language"
                className="flex flex-wrap gap-2"
              >
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = language === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setLanguage(opt.value);
                        updateUrl({ lang: opt.value });
                      }}
                      className={
                        active
                          ? "inline-flex min-h-11 items-center rounded-md border border-primary bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                          : "inline-flex min-h-11 items-center rounded-md border border-input bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
                      }
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </FramePanel>
      </Frame>

      {filteredItems.length === 0 ? (
        <Frame>
          <FramePanel className="flex flex-col items-start gap-3 py-6">
            <div className="flex flex-col gap-1">
              <h2 className="type-section-heading text-foreground">
                {initialItems.length === 0
                  ? "No previous papers published yet"
                  : "No matching question papers found"}
              </h2>
              <p className="type-meta text-muted-foreground">
                {initialItems.length === 0
                  ? "Verified official question papers and answer keys will appear here as they are indexed."
                  : "Adjust your search query or reset the active board, year, and language filters."}
              </p>
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            ) : null}
          </FramePanel>
        </Frame>
      ) : (
        <Frame>
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <FrameTitle className="tabular-nums">
                {filteredItems.length}{" "}
                {filteredItems.length === 1 ? "Paper" : "Papers"}
              </FrameTitle>
              <FrameDescription>
                Links open official board documents directly in a new tab.
              </FrameDescription>
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-input bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            ) : null}
          </FrameHeader>

          <FramePanel className="p-0">
            <ul className="divide-y divide-border">
              {filteredItems.map((paper) => {
                const inferredLang = inferPaperLanguage(paper);
                const langLabel = getLanguageBadgeLabel(inferredLang);
                const showGujaratiTitle =
                  Boolean(paper.examNameGu) && paper.examNameGu !== paper.examName;

                return (
                  <li
                    key={paper.id}
                    className="flex min-w-0 flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="primary-light">
                          {paper.authorityShort}
                        </Badge>
                        <Badge variant="outline" className="tabular-nums">
                          {paper.year}
                        </Badge>
                        {paper.stage ? (
                          <Badge variant="secondary">{paper.stage}</Badge>
                        ) : null}
                        {langLabel ? (
                          <Badge variant="outline">{langLabel}</Badge>
                        ) : null}
                      </div>

                      <h2 className="type-job-title break-words text-foreground">
                        {paper.examName}
                      </h2>

                      {showGujaratiTitle ? (
                        <p className="type-meta break-words font-gujarati text-muted-foreground">
                          {paper.examNameGu}
                        </p>
                      ) : null}

                      <p className="type-meta break-words text-muted-foreground">
                        Subject: {paper.subject}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 min-[420px]:flex-row min-[420px]:flex-wrap lg:shrink-0 lg:items-center">
                      <a
                        href={paper.officialPaperUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <FileText className="size-3.5" aria-hidden="true" />
                        <span>Question Paper</span>
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>

                      {paper.answerKeyUrl ? (
                        <a
                          href={paper.answerKeyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-input bg-card px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-hover active:bg-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          <span>Official Answer Key</span>
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          Answer key not published
                        </Badge>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </FramePanel>
        </Frame>
      )}
    </div>
  );
}
