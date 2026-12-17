"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bookmark, ExternalLink, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import {
  PAPERS_PAGE_SIZE,
  parsePapersSearchParams,
  serializePapersSearchParams,
  type PapersFilterState,
} from "@/features/preparation/query";
import type { QuestionPaper } from "@/features/preparation/types";

interface PapersLibraryViewProps {
  initialPapers?: QuestionPaper[];
  serverTotal?: number;
  serverPage?: number;
  serverPageSize?: number;
  serverTotalPages?: number;
  availableYears?: number[];
  isAuthenticated?: boolean;
}

export function PapersLibraryView({
  initialPapers = [],
  serverTotal,
  serverPage = 1,
  serverPageSize = PAPERS_PAGE_SIZE,
  serverTotalPages,
  availableYears = [],
  isAuthenticated = false,
}: PapersLibraryViewProps) {
  const { locale, savedResourceIds, toggleSavedResource, recordRecentResource } =
    useDashboard();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = React.useMemo<PapersFilterState>(
    () => parsePapersSearchParams(searchParams),
    [searchParams],
  );

  const [searchState, setSearchState] = React.useState({
    value: filters.q,
    syncedFrom: filters.q,
  });
  const searchDraft =
    filters.q !== searchState.syncedFrom ? filters.q : searchState.value;

  const updateFilters = React.useCallback(
    (patch: Partial<PapersFilterState>, options?: { replace?: boolean }) => {
      const next: PapersFilterState = {
        ...filters,
        ...patch,
        page: patch.page !== undefined ? patch.page : 1,
      };
      const params = serializePapersSearchParams(next);
      const qs = params.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      if (options?.replace) {
        router.replace(target, { scroll: false });
      } else {
        router.push(target, { scroll: false });
      }
    },
    [filters, pathname, router],
  );

  React.useEffect(() => {
    if (searchDraft === filters.q) return;
    const timer = window.setTimeout(() => {
      updateFilters({ q: searchDraft.trim() }, { replace: true });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchDraft, filters.q, updateFilters]);

  const total = serverTotal ?? initialPapers.length;
  const totalPages =
    serverTotalPages ?? Math.max(1, Math.ceil(total / serverPageSize));
  const currentPage = Math.min(Math.max(1, serverPage), totalPages);
  const startItem = total === 0 ? 0 : (currentPage - 1) * serverPageSize + 1;
  const endItem = Math.min(total, currentPage * serverPageSize);
  const hasActiveFilters =
    filters.q !== "" || filters.authority !== "all" || filters.year !== "all";

  return (
    <PageContainer lang={locale} className="flex flex-col gap-3 sm:gap-4">
      <PageHeader
        className="border-b-0 pb-0"
        title={
          locale === "gu"
            ? "અગાઉના પ્રશ્નપત્રો પુસ્તકાલય"
            : "Previous question papers"
        }
        description={
          locale === "gu"
            ? "પરીક્ષા, વર્ષ, વિષય અને આન્સર કી મુજબ સત્તાવાર પ્રશ્નપત્રો."
            : "Searchable archive of official Gujarat board question papers and answer keys."
        }
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchDraft}
            onChange={(e) =>
              setSearchState({ value: e.target.value, syncedFrom: filters.q })
            }
            placeholder="Search by exam name, subject, or stage..."
            aria-label="Search question papers"
            className="h-10 pl-9 pr-9"
          />
          {searchDraft ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchState({ value: "", syncedFrom: filters.q });
                updateFilters({ q: "" });
              }}
              className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 sm:w-40 sm:flex-initial">
            <Select
              value={filters.authority}
              onValueChange={(val) => updateFilters({ authority: val ?? "all" })}
            >
              <SelectTrigger aria-label="Filter by authority" className="min-h-11 sm:min-h-9 sm:h-9">
                <SelectValue>
                  {filters.authority === "all" ? "All boards" : filters.authority}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All boards</SelectItem>
                <SelectItem value="GPSC">GPSC</SelectItem>
                <SelectItem value="GSSSB">GSSSB</SelectItem>
                <SelectItem value="GPSSB">GPSSB</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 sm:w-32 sm:flex-initial">
            <Select
              value={filters.year}
              onValueChange={(val) => updateFilters({ year: val ?? "all" })}
            >
              <SelectTrigger aria-label="Filter by year" className="min-h-11 sm:min-h-9 sm:h-9">
                <SelectValue>
                  {filters.year === "all" ? "All years" : filters.year}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All years</SelectItem>
                {availableYears.map((yr) => (
                  <SelectItem key={yr} value={String(yr)}>
                    {yr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <p className="font-mono text-xs text-muted-foreground tabular-nums">
        {total === 0
          ? "0 question papers found"
          : `Showing ${startItem}–${endItem} of ${total} question papers`}
      </p>

      {initialPapers.length === 0 ? (
        <EmptyState
          title="No question papers match your filters"
          description="Try clearing the search query, authority, or year filter."
          actionLabel={hasActiveFilters ? "Reset filters" : undefined}
          onAction={
            hasActiveFilters
              ? () => {
                  setSearchState({ value: "", syncedFrom: filters.q });
                  router.push(pathname, { scroll: false });
                }
              : undefined
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exam</TableHead>
                  <TableHead>Board</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Subject &amp; Stage</TableHead>
                  <TableHead>Answer Key</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {initialPapers.map((pap) => {
                  const isSaved =
                    isAuthenticated && savedResourceIds.includes(pap.id);
                  return (
                    <TableRow key={pap.id}>
                      <TableCell className="font-medium">
                        {locale === "gu" ? pap.examNameGu : pap.examName}
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral">{pap.authorityShort}</Badge>
                      </TableCell>
                      <TableCell className="font-mono tabular-nums">
                        {pap.year}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {pap.subject} · {pap.stage}
                      </TableCell>
                      <TableCell className="text-xs">
                        {pap.answerKeyUrl ? (
                          <a
                            href={pap.answerKeyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                          >
                            <span>Official Key</span>
                            <ExternalLink className="size-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-muted-foreground">Not published</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <a
                            href={pap.officialPaperUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() =>
                              isAuthenticated && recordRecentResource(pap.id)
                            }
                            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                          >
                            <span>Official PDF</span>
                            <ExternalLink className="size-3" aria-hidden="true" />
                          </a>
                          {isAuthenticated ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="size-8"
                              aria-pressed={isSaved}
                              aria-label={
                                isSaved ? "Remove saved paper" : "Save paper"
                              }
                              onClick={() => toggleSavedResource(pap.id)}
                            >
                              <Bookmark
                                className={cn(
                                  "size-3.5",
                                  isSaved && "fill-primary text-primary",
                                )}
                                aria-hidden="true"
                              />
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Stacked Rows */}
          <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card md:hidden">
            {initialPapers.map((pap) => {
              const isSaved =
                isAuthenticated && savedResourceIds.includes(pap.id);
              return (
                <article key={pap.id} className="flex flex-col gap-2.5 px-4 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="neutral">{pap.authorityShort}</Badge>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {pap.year}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {pap.subject} · {pap.stage}
                    </span>
                  </div>

                  <p
                    className={cn(
                      "text-sm font-semibold text-foreground",
                      locale === "gu" ? "leading-[1.7]" : "leading-snug",
                    )}
                  >
                    {locale === "gu" ? pap.examNameGu : pap.examName}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-4">
                      <a
                        href={pap.officialPaperUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          isAuthenticated && recordRecentResource(pap.id)
                        }
                        className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-link hover:underline"
                      >
                        <span>Official PDF</span>
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                      {pap.answerKeyUrl ? (
                        <a
                          href={pap.answerKeyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-link hover:underline"
                        >
                          <span>Official Key</span>
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>

                    {isAuthenticated ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="min-h-11 min-w-11"
                        aria-pressed={isSaved}
                        aria-label={isSaved ? "Remove saved paper" : "Save paper"}
                        onClick={() => toggleSavedResource(pap.id)}
                      >
                        <Bookmark
                          className={cn(
                            "size-4",
                            isSaved && "fill-primary text-primary",
                          )}
                          aria-hidden="true"
                        />
                      </Button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {totalPages > 1 ? (
        <div className="mt-2 border-t border-border pt-4">
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onPageChange={(p) => updateFilters({ page: p })}
          />
        </div>
      ) : null}
    </PageContainer>
  );
}
