"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  ChevronRight,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { RecruitmentDetailPanel } from "@/features/dashboard/components/recruitment-detail-panel";
import type {
  DashboardFeedTab,
  DashboardListRow,
  DashboardRecruitmentQueryResult,
} from "@/features/dashboard/types";
import type { Recruitment } from "@/features/jobs/types";

interface RecruitmentsDashboardProps {
  initialData: DashboardRecruitmentQueryResult;
  initialSelectedSlug: string | null;
  initialDetail: Recruitment | null;
  isAuthenticated: boolean;
}

const AUTHORITY_OPTIONS = [
  { value: "ALL", label: "All boards" },
  { value: "GPSC", label: "GPSC" },
  { value: "GSSSB", label: "GSSSB" },
  { value: "GPSSB", label: "GPSSB" },
  { value: "OTHER", label: "Other boards" },
];

const TAB_OPTIONS: Array<{ id: DashboardFeedTab; label: string }> = [
  { id: "latest", label: "Latest" },
  { id: "closing_soon", label: "Closing soon" },
  { id: "saved", label: "Saved" },
];

function formatClosingBadge(row: DashboardListRow): string {
  if (row.daysRemaining === 0) return "Closes today";
  if (row.daysRemaining === 1) return "Closes tomorrow";
  if (row.daysRemaining !== null && row.daysRemaining > 1 && row.daysRemaining <= 7) {
    return `${row.daysRemaining} days left`;
  }
  return "";
}

export function RecruitmentsDashboard({
  initialData,
  initialSelectedSlug,
  initialDetail,
  isAuthenticated,
}: RecruitmentsDashboardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [tab, setTab] = React.useState<DashboardFeedTab>(initialData.tab);
  const [authority, setAuthority] = React.useState<string>(
    searchParams.get("authority") ?? "ALL"
  );
  const [searchInput, setSearchInput] = React.useState<string>(
    searchParams.get("q") ?? ""
  );
  const [debouncedQuery, setDebouncedQuery] = React.useState<string>(
    searchParams.get("q") ?? ""
  );

  const [feed, setFeed] = React.useState<DashboardRecruitmentQueryResult>(initialData);
  const [listLoading, setListLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [listError, setListError] = React.useState<string | null>(null);

  const [selectedSlug, setSelectedSlug] = React.useState<string | null>(
    initialSelectedSlug
  );
  const [detail, setDetail] = React.useState<Recruitment | null>(
    initialDetail
  );
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);

  const [savedIds, setSavedIds] = React.useState<Set<string>>(
    () => new Set(initialData.savedIds)
  );
  const savingIdsRef = React.useRef<Set<string>>(new Set());
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const [mobileDetailOpen, setMobileDetailOpen] = React.useState(false);
  const savedScrollYRef = React.useRef<number>(0);

  const listAbortRef = React.useRef<AbortController | null>(null);
  const detailAbortRef = React.useRef<AbortController | null>(null);
  const isFirstRender = React.useRef(true);

  const syncUrlParams = React.useCallback(
    (next: {
      tab?: DashboardFeedTab;
      q?: string;
      authority?: string;
      job?: string | null;
      push?: boolean;
    }) => {
      const params = new URLSearchParams(searchParams.toString());
      const nextTab = next.tab ?? tab;
      const nextQ = next.q !== undefined ? next.q : debouncedQuery;
      const nextAuth = next.authority !== undefined ? next.authority : authority;
      const nextJob = next.job !== undefined ? next.job : selectedSlug;

      if (nextTab === "latest") params.delete("tab");
      else params.set("tab", nextTab);

      if (nextQ.trim()) params.set("q", nextQ.trim());
      else params.delete("q");

      if (nextAuth && nextAuth !== "ALL") params.set("authority", nextAuth);
      else params.delete("authority");

      if (nextJob) params.set("job", nextJob);
      else params.delete("job");

      const qs = params.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      if (next.push) {
        router.push(target, { scroll: false });
      } else {
        router.replace(target, { scroll: false });
      }
    },
    [authority, debouncedQuery, pathname, router, searchParams, selectedSlug, tab]
  );

  // Debounce search input
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Fetch detail on demand when selectedSlug changes
  const fetchDetail = React.useCallback(async (slug: string) => {
    detailAbortRef.current?.abort();
    const controller = new AbortController();
    detailAbortRef.current = controller;
    setDetailLoading(true);
    setDetailError(null);
    try {
      const res = await fetch(
        `/api/dashboard/recruitments/${encodeURIComponent(slug)}`,
        { signal: controller.signal }
      );
      if (!res.ok) {
        throw new Error(
          res.status === 404
            ? "Recruitment record was not found."
            : "Failed to load recruitment details."
        );
      }
      const data = (await res.json()) as { recruitment: Recruitment };
      if (!controller.signal.aborted) {
        setDetail(data.recruitment);
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setDetailError((err as Error).message || "Network error loading details.");
    } finally {
      if (!controller.signal.aborted) {
        setDetailLoading(false);
      }
    }
  }, []);

  // Fetch list whenever tab / debouncedQuery / authority changes (skip initial mount if unchanged)
  const fetchList = React.useCallback(
    async (opts: {
      tab: DashboardFeedTab;
      q: string;
      authority: string;
      offset?: number;
      append?: boolean;
    }) => {
      listAbortRef.current?.abort();
      const controller = new AbortController();
      listAbortRef.current = controller;

      if (opts.append) {
        setLoadingMore(true);
      } else {
        setListLoading(true);
      }
      setListError(null);

      try {
        const params = new URLSearchParams({
          tab: opts.tab,
          q: opts.q.trim(),
          authority: opts.authority,
          offset: String(opts.offset ?? 0),
          limit: "20",
        });
        const res = await fetch(`/api/dashboard/recruitments?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error("Failed to load recruitments.");
        }
        const data = (await res.json()) as DashboardRecruitmentQueryResult;
        if (controller.signal.aborted) return;

        setSavedIds(new Set(data.savedIds));
        if (opts.append) {
          setFeed((prev) => ({
            ...data,
            items: [...prev.items, ...data.items],
          }));
        } else {
          setFeed(data);
          if (data.items.length > 0) {
            const keepCurrent = data.items.some((i) => i.slug === selectedSlug);
            const nextSlug = keepCurrent ? selectedSlug! : data.items[0].slug;
            if (nextSlug !== selectedSlug) {
              setSelectedSlug(nextSlug);
              void fetchDetail(nextSlug);
            }
          } else {
            setSelectedSlug(null);
            setDetail(null);
          }
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setListError((err as Error).message || "Network error loading recruitments.");
      } finally {
        if (!controller.signal.aborted) {
          setListLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [fetchDetail, selectedSlug]
  );

  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    syncUrlParams({ tab, q: debouncedQuery, authority });
    void fetchList({ tab, q: debouncedQuery, authority, offset: 0, append: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, debouncedQuery, authority]);

  // Browser Back/Forward support for `job` param
  React.useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const urlJob = params.get("job");
      if (urlJob) {
        setSelectedSlug(urlJob);
        void fetchDetail(urlJob);
      } else {
        setMobileDetailOpen(false);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [fetchDetail]);

  const handleSelectRow = (slug: string) => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      savedScrollYRef.current = window.scrollY;
      setMobileDetailOpen(true);
    }
    if (slug !== selectedSlug) {
      setSelectedSlug(slug);
      void fetchDetail(slug);
    }
    syncUrlParams({ job: slug, push: true });
  };

  const handleCloseMobileDetail = () => {
    setMobileDetailOpen(false);
    const y = savedScrollYRef.current;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: y, behavior: "auto" });
    });
  };

  const handleToggleSave = async (recruitmentId: string) => {
    if (!isAuthenticated) {
      const current = searchParams.toString()
        ? `${pathname}?${searchParams.toString()}`
        : pathname;
      router.push(`/login?callbackUrl=${encodeURIComponent(current)}`);
      return;
    }
    if (savingIdsRef.current.has(recruitmentId)) return;

    savingIdsRef.current.add(recruitmentId);
    setSavingId(recruitmentId);
    setSaveError(null);

    const wasSaved = savedIds.has(recruitmentId);
    const optimistic = new Set(savedIds);
    if (wasSaved) optimistic.delete(recruitmentId);
    else optimistic.add(recruitmentId);
    setSavedIds(optimistic);

    try {
      const res = await fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType: "job", resourceId: recruitmentId }),
      });
      if (!res.ok) {
        throw new Error(
          res.status === 401
            ? "Please sign in to save recruitments."
            : "Failed to save recruitment."
        );
      }
      const data = (await res.json()) as { saved: boolean };
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (data.saved) next.add(recruitmentId);
        else next.delete(recruitmentId);
        return next;
      });
      if (tab === "saved" && !data.saved) {
        void fetchList({ tab, q: debouncedQuery, authority, offset: 0, append: false });
      }
    } catch (err) {
      // Rollback optimistic update
      setSavedIds((prev) => {
        const rollback = new Set(prev);
        if (wasSaved) rollback.add(recruitmentId);
        else rollback.delete(recruitmentId);
        return rollback;
      });
      setSaveError((err as Error).message || "Unable to save recruitment.");
    } finally {
      savingIdsRef.current.delete(recruitmentId);
      setSavingId(null);
    }
  };

  const loginHref = `/login?callbackUrl=${encodeURIComponent(
    searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname
  )}`;

  return (
    <main className="flex min-w-0 flex-col gap-5">
      {/* Page Heading + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="type-page-heading text-foreground">Recruitments</h1>

        <div className="relative w-full min-w-0 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search jobs or boards"
            placeholder="Search jobs or boards"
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

      {/* Primary Tabs & Authority Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div role="tablist" aria-label="Recruitment views" className="flex flex-wrap items-center gap-1.5">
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

        <label className="flex items-center gap-2">
          <span className="sr-only">Filter by board</span>
          <select
            aria-label="Filter by board"
            value={authority}
            onChange={(e) => setAuthority(e.target.value)}
            className="min-h-11 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground"
          >
            {AUTHORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,56fr)_minmax(0,44fr)]">
        {/* Left Panel: Recruitment List */}
        <section aria-label="Recruitment list" className="min-w-0">
          {tab === "saved" && !isAuthenticated ? (
            <Frame>
              <FramePanel className="flex flex-col gap-3">
                <Alert variant="info">
                  <AlertTitle>Sign in to view saved recruitments</AlertTitle>
                  <AlertDescription>
                    Save Gujarat government recruitments to track deadlines and revisit them across devices.
                  </AlertDescription>
                </Alert>
                <div>
                  <Link
                    href={loginHref}
                    className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 type-body font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                  >
                    Sign in
                  </Link>
                </div>
              </FramePanel>
            </Frame>
          ) : listError ? (
            <Frame>
              <FramePanel className="flex flex-col gap-3">
                <Alert variant="destructive">
                  <AlertTitle>Unable to load recruitments</AlertTitle>
                  <AlertDescription>{listError}</AlertDescription>
                </Alert>
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      void fetchList({
                        tab,
                        q: debouncedQuery,
                        authority,
                        offset: 0,
                        append: false,
                      })
                    }
                    className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-4 type-body font-medium text-foreground hover:bg-hover"
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              </FramePanel>
            </Frame>
          ) : listLoading ? (
            <Frame aria-busy="true" aria-label="Loading recruitments">
              <FramePanel className="flex flex-col gap-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 w-full rounded-md bg-muted" />
                ))}
              </FramePanel>
            </Frame>
          ) : feed.items.length === 0 ? (
            <Frame>
              <FramePanel className="flex flex-col gap-3 py-6">
                <p className="type-job-title text-foreground">
                  {tab === "saved"
                    ? "No saved recruitments yet"
                    : "No matching recruitments found"}
                </p>
                <p className="type-meta text-muted-foreground">
                  {tab === "saved"
                    ? "Use the Save button on any recruitment to keep it here."
                    : "Try clearing your search query or switching back to All boards."}
                </p>
                {debouncedQuery || authority !== "ALL" ? (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput("");
                        setAuthority("ALL");
                      }}
                      className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-4 type-meta font-medium text-foreground hover:bg-hover"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : null}
              </FramePanel>
            </Frame>
          ) : (
            <Frame>
              <FramePanel className="p-0">
                {/* Column header */}
                <div className="grid grid-cols-[54px_minmax(0,1fr)] items-center gap-3 border-b border-border bg-secondary px-3 py-2 type-caption font-medium text-muted-foreground min-[320px]:grid-cols-[56px_minmax(0,1fr)_auto]">
                  <span>Published</span>
                  <span>Post &amp; Board</span>
                  <span className="hidden text-right min-[320px]:block">Apply by</span>
                </div>

                <ul className="divide-y divide-border">
                  {feed.items.map((row) => {
                    const isSelected = row.slug === selectedSlug;
                    const isSavedRow = savedIds.has(row.id);
                    const urgencyLabel = formatClosingBadge(row);

                    return (
                      <li key={row.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectRow(row.slug)}
                          aria-current={isSelected ? "true" : undefined}
                          className={cn(
                            "grid min-h-16 w-full grid-cols-[54px_minmax(0,1fr)] items-center gap-3 px-3 py-3 text-left transition-colors min-[320px]:grid-cols-[56px_minmax(0,1fr)_auto]",
                            isSelected
                              ? "border-l-[3px] border-l-primary bg-selected"
                              : "hover:bg-hover active:bg-active"
                          )}
                        >
                          {/* Published Day / Month */}
                          <div className="flex flex-col items-center justify-center tabular-nums">
                            <span className="type-job-title font-bold text-foreground">
                              {row.publishedDayLabel}
                            </span>
                            <span className="type-caption text-muted-foreground">
                              {row.publishedMonthLabel}
                            </span>
                          </div>

                          {/* Post & Board */}
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="type-job-title break-words text-foreground">
                              {row.title}
                            </span>
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 type-meta text-muted-foreground tabular-nums">
                              <span className="font-medium text-foreground/80">
                                {row.authorityShort}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {row.vacanciesTotal !== null
                                  ? `${row.vacanciesTotal.toLocaleString("en-IN")} vacancies`
                                  : "Posts pending"}
                              </span>
                              {isSavedRow ? (
                                <Bookmark
                                  className="inline size-3.5 text-primary"
                                  aria-label="Saved"
                                />
                              ) : null}
                            </div>
                            {/* Stacked Apply-by for ultra-small <320px viewports */}
                            <div className="flex flex-wrap items-center gap-2 pt-0.5 type-caption tabular-nums min-[320px]:hidden">
                              <span
                                className={cn(
                                  "font-medium",
                                  row.urgent ? "text-urgent-foreground" : "text-foreground"
                                )}
                              >
                                Apply by: {row.applicationCloseLabel ?? "Pending"}
                              </span>
                              {urgencyLabel ? (
                                <span className="font-medium text-urgent-foreground">
                                  ({urgencyLabel})
                                </span>
                              ) : null}
                            </div>
                          </div>

                          {/* Apply By (>=320px) */}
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
                              {urgencyLabel ? (
                                <span className="type-caption font-medium text-urgent-foreground">
                                  {urgencyLabel}
                                </span>
                              ) : null}
                            </div>
                            <ChevronRight
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {feed.hasMore ? (
                  <div className="border-t border-border p-3">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() =>
                        void fetchList({
                          tab,
                          q: debouncedQuery,
                          authority,
                          offset: feed.items.length,
                          append: true,
                        })
                      }
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-md border border-input bg-card px-4 type-meta font-medium text-foreground transition-colors hover:bg-hover disabled:opacity-60"
                    >
                      {loadingMore ? "Loading more..." : "Load more recruitments"}
                    </button>
                  </div>
                ) : null}
              </FramePanel>
            </Frame>
          )}
        </section>

        {/* Right Panel: Desktop Detail */}
        <aside
          aria-label="Selected recruitment details"
          className="hidden min-w-0 lg:sticky lg:top-20 lg:block"
        >
          <RecruitmentDetailPanel
            recruitment={detail}
            loading={detailLoading}
            error={detailError}
            onRetry={() => {
              if (selectedSlug) void fetchDetail(selectedSlug);
            }}
            isSaved={detail ? savedIds.has(detail.id) : false}
            isSaving={detail ? savingId === detail.id : false}
            saveError={saveError}
            onToggleSave={handleToggleSave}
            onDismissSaveError={() => setSaveError(null)}
            returnQuery={
              searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname
            }
          />
        </aside>
      </div>

      {/* Mobile Full-Screen Detail Experience (< lg) */}
      {mobileDetailOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Recruitment details"
          className="fixed inset-0 z-40 overflow-y-auto bg-background p-3 pb-24 lg:hidden"
        >
          <div className="mx-auto flex max-w-2xl flex-col gap-3">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <button
                type="button"
                onClick={handleCloseMobileDetail}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground hover:bg-hover"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span>Back to Recruitments</span>
              </button>
            </div>
            <RecruitmentDetailPanel
              recruitment={detail}
              loading={detailLoading}
              error={detailError}
              onRetry={() => {
                if (selectedSlug) void fetchDetail(selectedSlug);
              }}
              isSaved={detail ? savedIds.has(detail.id) : false}
              isSaving={detail ? savingId === detail.id : false}
              saveError={saveError}
              onToggleSave={handleToggleSave}
              onDismissSaveError={() => setSaveError(null)}
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}
