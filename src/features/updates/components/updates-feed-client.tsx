"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ExternalLink, Search, Share2, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import type { RecruitmentUpdate } from "@/features/updates/types";

const UPDATE_CATEGORIES = [
  { id: "all", label: "All Updates", labelGu: "બધા અપડેટ્સ" },
  { id: "admit-cards", label: "Call Letters", labelGu: "કોલ લેટર" },
  { id: "results", label: "Results", labelGu: "પરિણામ" },
  { id: "answer-keys", label: "Answer Keys", labelGu: "આન્સર કી" },
  { id: "exam-schedule", label: "Exam Dates", labelGu: "પરીક્ષા તારીખ" },
  { id: "corrigendum", label: "Corrections", labelGu: "સુધારા" },
  { id: "document-verification", label: "Other Notices", labelGu: "અન્ય સૂચનાઓ" },
] as const;

const AUTHORITIES = [
  { value: "all", label: "All Boards" },
  { value: "GSSSB", label: "GSSSB" },
  { value: "GPSSB", label: "GPSSB" },
  { value: "GHC", label: "Gujarat High Court" },
  { value: "GPRB", label: "GPRB" },
  { value: "GPSC", label: "GPSC" },
] as const;

interface UpdatesFeedClientProps {
  initialItems: RecruitmentUpdate[];
  initialCategory: string;
  initialQuery: string;
  initialAuthority: string;
}

export function UpdatesFeedClient({
  initialItems,
  initialCategory,
  initialQuery,
  initialAuthority,
}: UpdatesFeedClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [category, setCategory] = React.useState(initialCategory || "all");
  const [query, setQuery] = React.useState(initialQuery);
  const [authority, setAuthority] = React.useState(initialAuthority || "all");
  const [visibleCount, setVisibleCount] = React.useState(15);
  const [copiedSlug, setCopiedSlug] = React.useState<string | null>(null);

  const updateUrl = React.useCallback(
    (next: { category?: string; q?: string; authority?: string }) => {
      const params = new URLSearchParams(searchParams.toString());
      const cat = next.category ?? category;
      const qVal = next.q ?? query;
      const authVal = next.authority ?? authority;

      if (cat && cat !== "all") params.set("category", cat);
      else params.delete("category");

      if (qVal.trim()) params.set("q", qVal.trim());
      else params.delete("q");

      if (authVal && authVal !== "all") params.set("authority", authVal);
      else params.delete("authority");

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [authority, category, pathname, query, router, searchParams]
  );

  // Keep recruitment advertisements separate from updates feed
  const filteredItems = React.useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return initialItems
      .filter((item) => item.category !== "new-recruitment")
      .filter((item) => (category === "all" ? true : item.category === category))
      .filter((item) =>
        authority === "all" ? true : item.authorityShort === authority
      )
      .filter((item) => {
        if (!qLower) return true;
        return (
          item.title.toLowerCase().includes(qLower) ||
          item.titleGu.toLowerCase().includes(qLower) ||
          item.authorityShort.toLowerCase().includes(qLower) ||
          item.adNumber.toLowerCase().includes(qLower) ||
          item.recruitmentTitle.toLowerCase().includes(qLower)
        );
      })
      .sort((a, b) => b.publishedIso.localeCompare(a.publishedIso));
  }, [authority, category, initialItems, query]);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleCount < filteredItems.length;

  // Group chronologically by published date label
  const grouped = React.useMemo(() => {
    const map = new Map<string, RecruitmentUpdate[]>();
    for (const item of visibleItems) {
      const key = item.publishedLabel || item.publishedIso;
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [visibleItems]);

  const currentQueryString = React.useMemo(() => {
    const params = new URLSearchParams();
    if (category !== "all") params.set("category", category);
    if (query.trim()) params.set("q", query.trim());
    if (authority !== "all") params.set("authority", authority);
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [authority, category, pathname, query]);

  const handleShare = async (item: RecruitmentUpdate) => {
    const url = `${window.location.origin}/updates/${item.slug}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: item.title, url });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(item.slug);
      window.setTimeout(() => setCopiedSlug(null), 2000);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Latest Updates / તાજા અપડેટ્સ
        </h1>
        <p className="type-meta text-muted-foreground">
          Call letters, results, answer keys, exam dates, and official corrections
        </p>
      </div>

      {/* Controls: Search + Board Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search updates by title, board, or advertisement number"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              setVisibleCount(15);
              updateUrl({ q: val });
            }}
            placeholder="Search updates, boards, or Advt. No..."
            className="min-h-11 w-full rounded-md border border-input bg-card pr-10 pl-9 type-body text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                updateUrl({ q: "" });
              }}
              className="absolute top-1/2 right-1 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground"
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
            setVisibleCount(15);
            updateUrl({ authority: val });
          }}
          className="min-h-11 rounded-md border border-input bg-card px-3 type-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-52"
        >
          {AUTHORITIES.map((auth) => (
            <option key={auth.value} value={auth.value}>
              {auth.label}
            </option>
          ))}
        </select>
      </div>

      {/* Category Tabs */}
      <nav aria-label="Update categories" className="flex flex-wrap gap-2">
        {UPDATE_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setCategory(cat.id);
                setVisibleCount(15);
                updateUrl({ category: cat.id });
              }}
              className={
                active
                  ? "inline-flex min-h-11 items-center rounded-md bg-selected px-3 type-meta font-semibold text-selected-foreground transition-colors"
                  : "inline-flex min-h-11 items-center rounded-md border border-border bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover"
              }
            >
              {cat.label}
            </button>
          );
        })}
      </nav>

      {/* Date-grouped Feed */}
      {grouped.length === 0 ? (
        <Frame>
          <FrameHeader>
            <FrameTitle>No matching updates found</FrameTitle>
            <FrameDescription>
              Try clearing your search or selecting another board or category.
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setQuery("");
                setAuthority("all");
                updateUrl({ category: "all", q: "", authority: "all" });
              }}
              className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-hover"
            >
              Reset filters
            </button>
          </FramePanel>
        </Frame>
      ) : (
        <div className="flex flex-col gap-6">
          {grouped.map(([dateLabel, items]) => (
            <section key={dateLabel} className="flex flex-col gap-2">
              <h2 className="type-meta font-semibold text-muted-foreground tabular-nums">
                {dateLabel}
              </h2>
              <Frame>
                <FramePanel className="p-0">
                  <ul className="divide-y divide-border">
                    {items.map((item) => (
                      <li key={item.id} className="flex flex-col gap-2.5 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline">{item.typeLabel}</Badge>
                            <span className="type-caption font-medium text-muted-foreground">
                              {item.authorityShort}
                              {item.adNumber ? ` · ${item.adNumber}` : ""}
                            </span>
                          </div>
                          <span className="type-caption text-muted-foreground tabular-nums">
                            {item.publishedLabel}
                          </span>
                        </div>

                        <Link
                          href={`/updates/${item.slug}?returnTo=${encodeURIComponent(currentQueryString)}`}
                          className="type-job-title break-words font-semibold text-foreground transition-colors hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          {item.title}
                        </Link>

                        {item.titleGu && item.titleGu !== item.title ? (
                          <p className="type-body break-words text-muted-foreground">
                            {item.titleGu}
                          </p>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          {item.recruitmentSlug ? (
                            <Link
                              href={`/jobs/${item.recruitmentSlug}`}
                              className="inline-flex min-h-11 items-center type-caption font-medium text-primary hover:underline"
                            >
                              Related recruitment
                            </Link>
                          ) : null}

                          {item.sourceUrl ? (
                            <a
                              href={item.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-11 items-center gap-1 type-caption font-medium text-foreground hover:text-primary hover:underline"
                            >
                              <span>Official source</span>
                              <ExternalLink className="size-3.5" aria-hidden="true" />
                            </a>
                          ) : null}

                          <button
                            type="button"
                            onClick={() => void handleShare(item)}
                            className="inline-flex min-h-11 items-center gap-1.5 type-caption font-medium text-muted-foreground transition-colors hover:text-foreground"
                          >
                            {copiedSlug === item.slug ? (
                              <>
                                <Check className="size-3.5 text-primary" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="size-3.5" aria-hidden="true" />
                                <span>Share</span>
                              </>
                            )}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </FramePanel>
              </Frame>
            </section>
          ))}

          {hasMore ? (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 15)}
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-input bg-card px-5 type-body font-medium text-foreground transition-colors hover:bg-hover"
              >
                Load more updates ({filteredItems.length - visibleCount} remaining)
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
