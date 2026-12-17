"use client";

import * as React from "react";
import Link from "next/link";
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
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import {
  parseDirectorySearchParams,
  serializeDirectorySearchParams,
  SYLLABUS_PAGE_SIZE,
  type DirectoryFilterState,
} from "@/features/preparation/query";
import type { ExamSyllabus } from "@/features/preparation/types";

interface SyllabusLibraryViewProps {
  initialSyllabi?: ExamSyllabus[];
  serverTotal?: number;
  serverPage?: number;
  serverPageSize?: number;
  serverTotalPages?: number;
  isAuthenticated?: boolean;
}

export function SyllabusLibraryView({
  initialSyllabi = [],
  serverTotal,
  serverPage = 1,
  serverPageSize = SYLLABUS_PAGE_SIZE,
  serverTotalPages,
  isAuthenticated = false,
}: SyllabusLibraryViewProps) {
  const { locale, savedResourceIds, toggleSavedResource, recordRecentResource } =
    useDashboard();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = React.useMemo<DirectoryFilterState>(
    () => parseDirectorySearchParams(searchParams),
    [searchParams],
  );

  const [searchState, setSearchState] = React.useState({
    value: filters.q,
    syncedFrom: filters.q,
  });
  const searchDraft =
    filters.q !== searchState.syncedFrom ? filters.q : searchState.value;

  const updateFilters = React.useCallback(
    (patch: Partial<DirectoryFilterState>, options?: { replace?: boolean }) => {
      const next: DirectoryFilterState = {
        ...filters,
        ...patch,
        page: patch.page !== undefined ? patch.page : 1,
      };
      const params = serializeDirectorySearchParams(next);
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

  const total = serverTotal ?? initialSyllabi.length;
  const totalPages =
    serverTotalPages ?? Math.max(1, Math.ceil(total / serverPageSize));
  const currentPage = Math.min(Math.max(1, serverPage), totalPages);
  const startItem = total === 0 ? 0 : (currentPage - 1) * serverPageSize + 1;
  const endItem = Math.min(total, currentPage * serverPageSize);
  const hasActiveFilters = filters.q !== "" || filters.authority !== "all";

  return (
    <PageContainer lang={locale} className="flex flex-col gap-3 sm:gap-4">
      <PageHeader
        className="border-b-0 pb-0"
        title={locale === "gu" ? "અભ્યાસક્રમ પુસ્તકાલય" : "Syllabus library"}
        description={
          locale === "gu"
            ? "પરીક્ષા મુજબ વિષયવાર ગુણભાર, સમયગાળો, નેગેટિવ માર્કિંગ અને સત્તાવાર PDF."
            : "Stage-wise exam patterns, subject weightage, duration, and official syllabus references."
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
            placeholder="Search syllabus by exam or board..."
            aria-label="Search syllabus"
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

        <div className="sm:w-44">
          <Select
            value={filters.authority}
            onValueChange={(val) => updateFilters({ authority: val ?? "all" })}
          >
            <SelectTrigger aria-label="Filter by authority" className="min-h-11 sm:min-h-9 sm:h-9">
              <SelectValue>
                {filters.authority === "all" ? "All authorities" : filters.authority}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All authorities</SelectItem>
              <SelectItem value="GPSC">GPSC</SelectItem>
              <SelectItem value="GSSSB">GSSSB</SelectItem>
              <SelectItem value="GPSSB">GPSSB</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="font-mono text-xs text-muted-foreground tabular-nums">
        {total === 0
          ? "0 official syllabi available"
          : `Showing ${startItem}–${endItem} of ${total} syllabi`}
      </p>

      {initialSyllabi.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? "No matching syllabus found"
              : "Official syllabi not published yet"
          }
          description={
            hasActiveFilters
              ? "Clear search or authority filter to view available syllabi."
              : "Official syllabus PDFs have not been ingested into the library yet. You can browse official question papers or exam hubs in the meantime."
          }
          actionLabel={hasActiveFilters ? "Reset filters" : "Browse previous papers"}
          onAction={() => {
            if (hasActiveFilters) {
              setSearchState({ value: "", syncedFrom: filters.q });
              router.push(pathname, { scroll: false });
            } else {
              router.push("/preparation/papers");
            }
          }}
        />
      ) : (
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {initialSyllabi.map((syl) => {
            const isSaved = isAuthenticated && savedResourceIds.includes(syl.id);
            const firstStage = syl.stages[0];
            return (
              <article
                key={syl.id}
                className="flex flex-col justify-between gap-4 px-4 py-3.5 lg:flex-row lg:items-center"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{syl.authorityShort}</Badge>
                    {syl.adNumber !== "N/A" ? (
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        Advt. {syl.adNumber}
                      </span>
                    ) : null}
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      Updated {syl.lastUpdatedLabel}
                    </span>
                  </div>

                  <Link
                    href={`/preparation/syllabus/${syl.slug}`}
                    onClick={() => isAuthenticated && recordRecentResource(syl.id)}
                    className={cn(
                      "text-base font-semibold text-foreground hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm",
                      locale === "gu" ? "leading-[1.7]" : "leading-snug",
                    )}
                  >
                    {locale === "gu" ? syl.examTitleGu : syl.examTitle}
                  </Link>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      Stages:{" "}
                      <strong className="font-mono text-foreground">
                        {syl.stages.length}
                      </strong>
                    </span>
                    {firstStage?.totalMarks !== null && firstStage?.totalMarks !== undefined ? (
                      <span>
                        Marks:{" "}
                        <strong className="font-mono text-foreground">
                          {firstStage.totalMarks}
                        </strong>
                      </span>
                    ) : null}
                    {firstStage?.duration ? (
                      <span>
                        Duration:{" "}
                        <strong className="font-mono text-foreground">
                          {firstStage.duration}
                        </strong>
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {isAuthenticated ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 sm:size-9"
                      aria-pressed={isSaved}
                      aria-label={isSaved ? "Remove saved syllabus" : "Save syllabus"}
                      onClick={() => toggleSavedResource(syl.id)}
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
                  <a
                    href={syl.officialPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
                  >
                    <span>Official PDF</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                  <Link
                    href={`/preparation/syllabus/${syl.slug}`}
                    onClick={() => isAuthenticated && recordRecentResource(syl.id)}
                    className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
                  >
                    View Syllabus
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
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
