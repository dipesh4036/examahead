"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bookmark, Calendar, Search, X } from "lucide-react";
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
  EXAMS_PAGE_SIZE,
  parseDirectorySearchParams,
  serializeDirectorySearchParams,
  type DirectoryFilterState,
} from "@/features/preparation/query";
import type { ExamHub } from "@/features/preparation/types";

function isRedundantOverview(
  overview: string,
  title: string,
): boolean {
  const o = overview.trim().toLowerCase();
  const t = title.trim().toLowerCase();
  if (!o || o === t) return true;
  if (o.startsWith(t) && o.includes("conducted by")) return true;
  if (o.startsWith(t) && (o.endsWith(")") || o.endsWith(")."))) return true;
  return false;
}

interface ExamsDirectoryViewProps {
  initialHubs?: ExamHub[];
  serverTotal?: number;
  serverPage?: number;
  serverPageSize?: number;
  serverTotalPages?: number;
  isAuthenticated?: boolean;
}

export function ExamsDirectoryView({
  initialHubs = [],
  serverTotal,
  serverPage = 1,
  serverPageSize = EXAMS_PAGE_SIZE,
  serverTotalPages,
  isAuthenticated = false,
}: ExamsDirectoryViewProps) {
  const { locale, trackedExamIds, toggleTrackedExam } = useDashboard();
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

  const total = serverTotal ?? initialHubs.length;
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
        title={locale === "gu" ? "પરીક્ષા હબ" : "Examinations directory"}
        description={
          locale === "gu"
            ? "દરેક પરીક્ષા માટે ભરતી, અભ્યાસક્રમ, પ્રશ્નપત્રો અને પરિણામોનું કેન્દ્ર."
            : "Exam hubs combining recruitment, syllabus, previous papers, cut-offs, and updates."
        }
        actions={
          <Link
            href="/exams/calendar"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-semibold text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
          >
            <Calendar className="size-4" aria-hidden="true" />
            <span>Exam Calendar</span>
          </Link>
        }
      />

      {/* Search & Board Filter */}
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
            placeholder={
              locale === "gu"
                ? "પરીક્ષા અથવા બોર્ડ શોધો..."
                : "Search by exam title or recruiting board..."
            }
            aria-label="Search examinations"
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
            onValueChange={(v) => updateFilters({ authority: v ?? "all" })}
          >
            <SelectTrigger aria-label="Filter by board" className="min-h-11 sm:min-h-9 sm:h-9">
              <SelectValue>
                {filters.authority === "all" ? "All boards" : filters.authority}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All boards</SelectItem>
              <SelectItem value="GPSC">GPSC</SelectItem>
              <SelectItem value="GSSSB">GSSSB</SelectItem>
              <SelectItem value="GPSSB">GPSSB</SelectItem>
              <SelectItem value="GHC">Gujarat High Court</SelectItem>
              <SelectItem value="GPRB">Gujarat Police</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="font-mono text-xs text-muted-foreground tabular-nums">
        {total === 0
          ? "0 examinations found"
          : `Showing ${startItem}–${endItem} of ${total} examinations`}
      </p>

      {initialHubs.length === 0 ? (
        <EmptyState
          title="No matching examination hubs"
          description={
            hasActiveFilters
              ? "Try clearing your search query or switching board filters."
              : "Synchronize official recruitment sources or check back once exam schedules are ingested."
          }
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
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {initialHubs.map((hub) => {
            const title = locale === "gu" ? hub.titleGu : hub.title;
            const overview = locale === "gu" ? hub.overviewGu : hub.overview;
            const showOverview = !isRedundantOverview(overview, title);
            const canTrack = isAuthenticated && Boolean(hub.recruitmentId);
            const isTracked =
              canTrack && trackedExamIds.includes(hub.recruitmentId);

            return (
              <article
                key={hub.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/25 lg:flex-row lg:items-center lg:gap-5"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral">{hub.authorityShort}</Badge>
                    {hub.nextExamDateLabel ? (
                      <Badge variant="info">{hub.nextExamDateLabel}</Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Exam date not announced
                      </span>
                    )}
                    {hub.syllabusSlug ? (
                      <Badge variant="success">Syllabus</Badge>
                    ) : null}
                  </div>

                  <Link
                    href={`/exams/${hub.slug}`}
                    className={cn(
                      "text-base font-semibold text-foreground hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm",
                      locale === "gu" ? "leading-[1.7]" : "leading-snug",
                    )}
                  >
                    {title}
                  </Link>

                  {showOverview ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {overview}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {hub.authorityFull}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {canTrack ? (
                    <Button
                      type="button"
                      variant={isTracked ? "secondary" : "outline"}
                      size="sm"
                      className="min-h-11 sm:min-h-9"
                      aria-pressed={isTracked}
                      onClick={() => toggleTrackedExam(hub.recruitmentId)}
                    >
                      <Bookmark
                        className={cn(
                          "size-4",
                          isTracked && "fill-primary text-primary",
                        )}
                        aria-hidden="true"
                      />
                      <span>{isTracked ? "Tracked" : "Track"}</span>
                    </Button>
                  ) : null}

                  <Link
                    href={`/exams/${hub.slug}`}
                    className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9 sm:h-9"
                  >
                    {locale === "gu" ? "વિગતો જુઓ" : "View exam"}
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
