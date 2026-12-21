"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bookmark, ChevronRight, RefreshCw, Search, X } from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import type {
  DashboardFeedTab,
  DashboardListRow,
  DashboardRecruitmentQueryResult,
} from "@/features/dashboard/types";

interface JobsDirectoryClientProps {
  initialData: DashboardRecruitmentQueryResult;
  isAuthenticated: boolean;
}

const TAB_OPTIONS: Array<{ id: DashboardFeedTab; label: string }> = [
  { id: "latest", label: "Latest" },
  { id: "closing_soon", label: "Closing soon" },
  { id: "saved", label: "Saved" },
];

const BOARD_OPTIONS = [
  { value: "ALL", label: "All boards" },
  { value: "GPSC", label: "GPSC" },
  { value: "GSSSB", label: "GSSSB" },
  { value: "GPSSB", label: "GPSSB" },
  { value: "OTHER", label: "Other boards" },
];

const QUALIFICATION_OPTIONS = [
  { value: "ALL", label: "All qualifications" },
  { value: "graduate", label: "Graduate" },
  { value: "engineering", label: "Engineering (B.E./B.Tech)" },
  { value: "postgraduate", label: "Postgraduate" },
  { value: "school", label: "10th / 12th / Diploma" },
];

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "all", label: "All statuses" },
  { value: "closed", label: "Closed / Past" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "closing_soon", label: "Closing soonest" },
  { value: "vacancies", label: "Most vacancies" },
];

function formatUrgency(row: DashboardListRow): string | null {
  if (row.daysRemaining === null || row.daysRemaining < 0) return null;
  if (row.daysRemaining === 0) return "Closes today";
  if (row.daysRemaining === 1) return "Closes tomorrow";
  if (row.daysRemaining <= 7) return `${row.daysRemaining} days left`;
  return null;
}

export function JobsDirectoryClient({
  initialData,
  isAuthenticated,
}: JobsDirectoryClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [tab, setTab] = React.useState<DashboardFeedTab>(initialData.tab);
  const [searchInput, setSearchInput] = React.useState(
    searchParams.get("q") ?? ""
  );
  const [debouncedQuery, setDebouncedQuery] = React.useState(
    searchParams.get("q") ?? ""
  );
  const [authority, setAuthority] = React.useState(
    searchParams.get("authority") ?? "ALL"
  );
  const [qualification, setQualification] = React.useState(
    searchParams.get("qualification") ?? "ALL"
  );
  const [statusFilter, setStatusFilter] = React.useState(
    searchParams.get("statusFilter") ?? "open"
  );
  const [sort, setSort] = React.useState(searchParams.get("sort") ?? "newest");

  const [feed, setFeed] = React.useState<DashboardRecruitmentQueryResult>(initialData);
  const [loading, setLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [savedIds, setSavedIds] = React.useState<Set<string>>(
    () => new Set(initialData.savedIds)
  );

  const abortRef = React.useRef<AbortController | null>(null);
  const isFirstRender = React.useRef(true);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchInput), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Restore scroll position when returning from /jobs/[slug]
  React.useEffect(() => {
    const key = `jobs_scroll:${window.location.search}`;
    const saved = window.sessionStorage.getItem(key);
    if (saved) {
      const y = Number.parseInt(saved, 10);
      if (Number.isFinite(y) && y > 0) {
        window.requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "auto" }));
      }
      window.sessionStorage.removeItem(key);
    }
  }, []);

  const syncUrl = React.useCallback(() => {
    const params = new URLSearchParams();
    if (tab !== "latest") params.set("tab", tab);
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (authority !== "ALL") params.set("authority", authority);
    if (qualification !== "ALL") params.set("qualification", qualification);
    if (statusFilter !== "open") params.set("statusFilter", statusFilter);
    if (sort !== "newest") params.set("sort", sort);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [authority, debouncedQuery, pathname, qualification, router, sort, statusFilter, tab]);

  const fetchList = React.useCallback(
    async (offset = 0, append = false) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          tab,
          q: debouncedQuery.trim(),
          authority,
          qualification,
          statusFilter,
          sort,
          offset: String(offset),
          limit: "20",
        });
        const res = await fetch(`/api/dashboard/recruitments?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load recruitments.");
        const data = (await res.json()) as DashboardRecruitmentQueryResult;
        if (controller.signal.aborted) return;
        setSavedIds(new Set(data.savedIds));
        if (append) {
          setFeed((prev) => ({ ...data, items: [...prev.items, ...data.items] }));
        } else {
          setFeed(data);
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message || "Network error loading recruitments.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [authority, debouncedQuery, qualification, sort, statusFilter, tab]
  );

  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    syncUrl();
    void fetchList(0, false);
  }, [authority, debouncedQuery, fetchList, qualification, sort, statusFilter, syncUrl, tab]);

  const currentReturnQuery = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;
  const loginHref = `/login?callbackUrl=${encodeURIComponent(currentReturnQuery)}`;

  return (
    <main className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="type-page-heading text-foreground">Jobs</h1>

        <div className="relative w-full min-w-0 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search recruitment, board, or advertisement"
            placeholder="Search recruitment, board, or advt. no."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="min-h-11 w-full rounded-md border border-input bg-card pr-11 pl-9 type-body text-foreground placeholder:text-muted-foreground"
          />
          {searchInput ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchInput("")}
              className="absolute top-1/2 right-0 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabs & Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div role="tablist" aria-label="Jobs views" className="flex flex-wrap items-center gap-1.5">
          {TAB_OPTIONS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-md px-3 type-body transition-colors",
                  active
                    ? "bg-selected font-semibold text-selected-foreground"
                    : "font-medium text-muted-foreground hover:bg-hover hover:text-foreground"
                )}
              >
                <span>{t.label}</span>
                {t.id === "closing_soon" && feed.closingSoonCount > 0 ? (
                  <Badge variant="warning-light" className="tabular-nums">
                    {feed.closingSoonCount}
                  </Badge>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by board"
            value={authority}
            onChange={(e) => setAuthority(e.target.value)}
            className="min-h-11 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground"
          >
            {BOARD_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by qualification"
            value={qualification}
            onChange={(e) => setQualification(e.target.value)}
            className="min-h-11 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground"
          >
            {QUALIFICATION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-11 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort recruitments"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="min-h-11 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Full-Width Listing (No Permanent Right Preview) */}
      {tab === "saved" && !isAuthenticated ? (
        <Frame>
          <FramePanel className="flex flex-col gap-3">
            <Alert variant="info">
              <AlertTitle>Sign in to view saved recruitments</AlertTitle>
              <AlertDescription>
                Save recruitments to track deadlines and return to them anytime.
              </AlertDescription>
            </Alert>
            <div>
              <Link
                href={loginHref}
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 type-body font-medium text-primary-foreground hover:bg-primary-hover"
              >
                Sign in
              </Link>
            </div>
          </FramePanel>
        </Frame>
      ) : error ? (
        <Frame>
          <FramePanel className="flex flex-col gap-3">
            <Alert variant="destructive">
              <AlertTitle>Unable to load recruitments</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            <div>
              <button
                type="button"
                onClick={() => void fetchList(0, false)}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-4 type-body font-medium text-foreground hover:bg-hover"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          </FramePanel>
        </Frame>
      ) : loading ? (
        <Frame aria-busy="true" aria-label="Loading jobs">
          <FramePanel className="flex flex-col gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 w-full rounded-md bg-muted" />
            ))}
          </FramePanel>
        </Frame>
      ) : feed.items.length === 0 ? (
        <Frame>
          <FramePanel className="flex flex-col gap-3 py-6">
            <p className="type-job-title text-foreground">
              No matching recruitments found
            </p>
            <p className="type-meta text-muted-foreground">
              Adjust your search query or reset active filters to view all available recruitments.
            </p>
            <div>
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setAuthority("ALL");
                  setQualification("ALL");
                  setStatusFilter("open");
                  setSort("newest");
                  setTab("latest");
                }}
                className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-4 type-meta font-medium text-foreground hover:bg-hover"
              >
                Reset filters
              </button>
            </div>
          </FramePanel>
        </Frame>
      ) : (
        <Frame>
          <FramePanel className="p-0">
            <div className="grid grid-cols-[54px_minmax(0,1fr)] items-center gap-3 border-b border-border bg-secondary px-3 py-2 type-caption font-medium text-muted-foreground min-[320px]:grid-cols-[56px_minmax(0,1fr)_auto]">
              <span>Published</span>
              <span>Post &amp; Board</span>
              <span className="hidden text-right min-[320px]:block">Apply by</span>
            </div>

            <ul className="divide-y divide-border">
              {feed.items.map((row) => {
                const urgency = formatUrgency(row);
                const isSaved = savedIds.has(row.id);
                return (
                  <li key={row.id}>
                    <Link
                      href={`/jobs/${row.slug}?returnTo=${encodeURIComponent(currentReturnQuery)}`}
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          window.sessionStorage.setItem(
                            `jobs_scroll:${window.location.search}`,
                            String(window.scrollY)
                          );
                        }
                      }}
                      className="grid min-h-16 w-full grid-cols-[54px_minmax(0,1fr)] items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-hover active:bg-active min-[320px]:grid-cols-[56px_minmax(0,1fr)_auto]"
                    >
                      <div className="flex flex-col items-center justify-center tabular-nums">
                        <span className="type-job-title font-bold text-foreground">
                          {row.publishedDayLabel}
                        </span>
                        <span className="type-caption text-muted-foreground">
                          {row.publishedMonthLabel}
                        </span>
                      </div>

                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="type-job-title break-words text-foreground">
                          {row.title}
                        </span>
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 type-meta text-muted-foreground tabular-nums">
                          <span className="font-medium text-foreground/80">
                            {row.authorityShort}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{row.adNumber}</span>
                          {row.vacanciesTotal !== null ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{row.vacanciesTotal.toLocaleString("en-IN")} posts</span>
                            </>
                          ) : null}
                          {isSaved ? (
                            <Bookmark
                              className="inline size-3.5 text-primary"
                              aria-label="Saved"
                            />
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5 type-caption tabular-nums min-[320px]:hidden">
                          <span
                            className={cn(
                              "font-medium",
                              row.urgent ? "text-urgent-foreground" : "text-foreground"
                            )}
                          >
                            {row.applicationCloseLabel
                              ? `Apply by ${row.applicationCloseLabel}`
                              : "Deadline pending"}
                          </span>
                          {urgency ? (
                            <span className="font-medium text-urgent-foreground">
                              ({urgency})
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="hidden items-center gap-1.5 text-right tabular-nums min-[320px]:flex">
                        <div className="flex flex-col items-end">
                          <span
                            className={cn(
                              "type-meta font-medium",
                              row.urgent ? "text-urgent-foreground" : "text-foreground"
                            )}
                          >
                            {row.applicationCloseLabel ?? "Pending"}
                          </span>
                          {urgency ? (
                            <span className="type-caption font-medium text-urgent-foreground">
                              {urgency}
                            </span>
                          ) : null}
                        </div>
                        <ChevronRight
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>

            {feed.hasMore ? (
              <div className="border-t border-border p-3">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void fetchList(feed.items.length, true)}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-md border border-input bg-card px-4 type-meta font-medium text-foreground transition-colors hover:bg-hover disabled:opacity-60"
                >
                  {loadingMore ? "Loading more..." : "Load more recruitments"}
                </button>
              </div>
            ) : null}
          </FramePanel>
        </Frame>
      )}
    </main>
  );
}
