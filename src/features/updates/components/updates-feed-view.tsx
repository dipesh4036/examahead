"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  Check,
  ExternalLink,
  FileText,
  MailOpen,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { UPDATE_CATEGORIES } from "@/features/updates/config/categories";
import {
  parseUpdateSearchParams,
  serializeUpdateSearchParams,
  UPDATES_PAGE_SIZE,
  type UpdateFilterState,
  type UpdateSort,
} from "@/features/updates/query";
import type {
  RecruitmentUpdate,
  UpdateCategorySlug,
} from "@/features/updates/types";

function isGenericOrDuplicateSummary(
  summary: string,
  title: string,
): boolean {
  const s = summary.trim().toLowerCase();
  const t = title.trim().toLowerCase();
  if (!s) return true;
  if (s === t || t.includes(s)) return true;
  if (/^[a-z\s-]+notice from [a-z0-9\s_]+$/i.test(s)) return true;
  return false;
}

interface UpdatesFeedViewProps {
  initialCategory?: UpdateCategorySlug | "all";
  initialUpdates?: RecruitmentUpdate[];
  serverTotal?: number;
  serverPage?: number;
  serverPageSize?: number;
  serverTotalPages?: number;
  requiresAuthForFilter?: "tracked" | null;
  isAuthenticated?: boolean;
}

export function UpdatesFeedView({
  initialCategory = "all",
  initialUpdates = [],
  serverTotal,
  serverPage = 1,
  serverPageSize = UPDATES_PAGE_SIZE,
  serverTotalPages,
  requiresAuthForFilter = null,
  isAuthenticated = false,
}: UpdatesFeedViewProps) {
  const {
    locale,
    readUpdateIds,
    toggleUpdateRead,
    bookmarkedUpdateIds,
    toggleUpdateBookmark,
    trackedExamIds,
  } = useDashboard();

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = React.useMemo<UpdateFilterState>(
    () => parseUpdateSearchParams(searchParams),
    [searchParams],
  );

  const [searchState, setSearchState] = React.useState({
    value: filters.q,
    syncedFrom: filters.q,
  });
  const searchDraft =
    filters.q !== searchState.syncedFrom ? filters.q : searchState.value;

  const updateFilters = React.useCallback(
    (patch: Partial<UpdateFilterState>, options?: { replace?: boolean }) => {
      const next: UpdateFilterState = {
        ...filters,
        ...patch,
        page: patch.page !== undefined ? patch.page : 1,
      };
      const params = serializeUpdateSearchParams(next);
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

  const currentUrl = React.useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  const orderedUpdates = React.useMemo(() => {
    if (!isAuthenticated || filters.sort !== "unread") {
      return initialUpdates;
    }
    return [...initialUpdates].sort((a, b) => {
      const aRead = readUpdateIds.includes(a.id) ? 1 : 0;
      const bRead = readUpdateIds.includes(b.id) ? 1 : 0;
      if (aRead !== bRead) return aRead - bRead;
      return b.publishedIso.localeCompare(a.publishedIso);
    });
  }, [initialUpdates, isAuthenticated, filters.sort, readUpdateIds]);

  const total = serverTotal ?? orderedUpdates.length;
  const totalPages =
    serverTotalPages ?? Math.max(1, Math.ceil(total / serverPageSize));
  const currentPage = Math.min(Math.max(1, serverPage), totalPages);
  const startItem = total === 0 ? 0 : (currentPage - 1) * serverPageSize + 1;
  const endItem = Math.min(total, currentPage * serverPageSize);

  const activeCategoryMeta = UPDATE_CATEGORIES.find(
    (c) => c.slug === initialCategory,
  );

  const hasActiveFilters =
    filters.q !== "" ||
    filters.authority !== "all" ||
    filters.trackedOnly ||
    filters.sort !== "latest";

  return (
    <PageContainer lang={locale} className="flex flex-col gap-3 sm:gap-4">
      <PageHeader
        className="border-b-0 pb-0"
        title={
          activeCategoryMeta
            ? locale === "gu"
              ? activeCategoryMeta.labelGu
              : activeCategoryMeta.label
            : locale === "gu"
              ? "તાજા ભરતી અપડેટ્સ"
              : "Latest updates"
        }
        description={
          locale === "gu"
            ? "સત્તાવાર નોટિફિકેશન, કોલ લેટર, પરિણામ, આન્સર કી અને સુધારા જાહેરાતો."
            : "Official Gujarat government recruitment notices, admit cards, results, answer keys, and corrigenda."
        }
        actions={
          !isAuthenticated ? (
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(currentUrl)}`}
              className="hidden text-xs font-medium text-link hover:underline sm:inline-flex"
            >
              Sign in to bookmark &amp; track updates
            </Link>
          ) : null
        }
      />

      {/* Category Links with Mobile Scroll Affordance */}
      <div className="relative">
        <nav
          aria-label="Update categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 pr-8"
        >
          <Link
            href="/updates"
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8",
              initialCategory === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-secondary",
            )}
          >
            {locale === "gu" ? "બધા અપડેટ્સ" : "All Updates"}
          </Link>
          {UPDATE_CATEGORIES.map((cat) => {
            const active = initialCategory === cat.slug;
            return (
              <Link
                key={cat.slug}
                href={`/updates/${cat.slug}`}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-secondary",
                )}
              >
                {locale === "gu" ? cat.labelGu : cat.label}
              </Link>
            );
          })}
        </nav>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 bottom-1 w-8 bg-gradient-to-l from-background to-transparent sm:hidden"
        />
      </div>

      {/* Search & Filters Toolbar */}
      <div className="flex flex-col gap-2.5">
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
                setSearchState({
                  value: e.target.value,
                  syncedFrom: filters.q,
                })
              }
              placeholder={
                locale === "gu"
                  ? "શીર્ષક, બોર્ડ અથવા જાહેરાત ક્રમાંક શોધો..."
                  : "Search updates by title, board, or advt. number..."
              }
              aria-label="Search updates"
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
                className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground active:opacity-80 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 sm:w-40 sm:flex-initial">
              <Select
                value={filters.authority}
                onValueChange={(v) => updateFilters({ authority: v ?? "all" })}
              >
                <SelectTrigger
                  aria-label="Filter by board"
                  className="min-h-11 sm:min-h-9 sm:h-9"
                >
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

            <div className="flex-1 sm:w-36 sm:flex-initial">
              <Select
                value={filters.sort}
                onValueChange={(v) => updateFilters({ sort: v as UpdateSort })}
              >
                <SelectTrigger
                  aria-label="Sort updates"
                  className="min-h-11 sm:min-h-9 sm:h-9"
                >
                  <SelectValue>
                    {filters.sort === "oldest"
                      ? "Oldest first"
                      : filters.sort === "unread"
                        ? "Unread first"
                        : "Latest first"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">Latest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  {isAuthenticated ? (
                    <SelectItem value="unread">Unread first</SelectItem>
                  ) : null}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          {isAuthenticated ? (
            <label className="inline-flex cursor-pointer items-center gap-2 text-foreground">
              <Checkbox
                checked={filters.trackedOnly}
                onCheckedChange={(checked) =>
                  updateFilters({ trackedOnly: Boolean(checked) })
                }
              />
              <span>Only my tracked exams ({trackedExamIds.length})</span>
            </label>
          ) : (
            <span />
          )}

          <p className="font-mono tabular-nums">
            {total === 0
              ? "0 updates found"
              : `Showing ${startItem}–${endItem} of ${total} updates`}
          </p>
        </div>
      </div>

      {/* Feed */}
      {requiresAuthForFilter === "tracked" ? (
        <EmptyState
          title="Sign in to filter by tracked exams"
          description="Tracked exam notifications are personalized to your account."
          actionLabel="Sign in with Google"
          onAction={() =>
            router.push(`/login?callbackUrl=${encodeURIComponent(currentUrl)}`)
          }
        />
      ) : orderedUpdates.length === 0 ? (
        <EmptyState
          title="No updates match these filters"
          description="Try clearing the search query or switching to All Updates."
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
          {orderedUpdates.map((item) => {
            const isRead = isAuthenticated && readUpdateIds.includes(item.id);
            const isBookmarked =
              isAuthenticated && bookmarkedUpdateIds.includes(item.id);
            const displayTitle = locale === "gu" ? item.titleGu : item.title;
            const rawSummary =
              locale === "gu"
                ? item.shortDescriptionGu
                : item.shortDescription;
            const showSummary = !isGenericOrDuplicateSummary(
              rawSummary,
              displayTitle,
            );

            return (
              <article
                key={item.id}
                className={cn(
                  "flex flex-col gap-2.5 px-4 py-3.5 transition-colors hover:bg-secondary/30",
                  isAuthenticated && !isRead && "bg-accent/30",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral">{item.authorityShort}</Badge>
                    <Badge variant="info">
                      {locale === "gu" ? item.typeLabelGu : item.typeLabel}
                    </Badge>
                    {item.adNumber !== "N/A" ? (
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {item.adNumber}
                      </span>
                    ) : null}
                    {isAuthenticated && !isRead ? (
                      <Badge variant="warning">Unread</Badge>
                    ) : null}
                  </div>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {item.publishedLabel}
                  </span>
                </div>

                <Link
                  href={`/updates/${item.slug}`}
                  className={cn(
                    "text-base font-semibold text-foreground hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm",
                    locale === "gu" ? "leading-[1.7]" : "leading-snug",
                  )}
                >
                  {displayTitle}
                </Link>

                {showSummary ? (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {rawSummary}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href={`/updates/${item.slug}`}
                      className="inline-flex min-h-9 items-center text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      {locale === "gu" ? "સંપૂર્ણ વિગત" : "View notice"}
                    </Link>

                    {item.recruitmentSlug ? (
                      <Link
                        href={`/jobs/${item.recruitmentSlug}`}
                        className="inline-flex min-h-9 items-center text-xs font-medium text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      >
                        {locale === "gu" ? "સંબંધિત ભરતી" : "Related job"}
                      </Link>
                    ) : null}

                    <a
                      href={item.officialPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      <FileText className="size-3.5" aria-hidden="true" />
                      <span>Official PDF</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>

                  {isAuthenticated ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-9"
                        aria-pressed={isRead}
                        onClick={() => toggleUpdateRead(item.id)}
                      >
                        {isRead ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : (
                          <MailOpen className="size-3.5" aria-hidden="true" />
                        )}
                        <span>{isRead ? "Read" : "Mark read"}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-9"
                        aria-pressed={isBookmarked}
                        aria-label={
                          isBookmarked ? "Remove saved update" : "Save update"
                        }
                        onClick={() => toggleUpdateBookmark(item.id)}
                      >
                        <Bookmark
                          className={cn(
                            "size-4",
                            isBookmarked && "fill-primary text-primary",
                          )}
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  ) : null}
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
