"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Check,
  ExternalLink,
  FileText,
  MailOpen,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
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
import { UPDATE_CATEGORIES } from "@/features/updates/data/mock-updates";
import type {
  RecruitmentUpdate,
  UpdateCategorySlug,
} from "@/features/updates/types";

const PAGE_SIZE = 5;

export function UpdatesFeedView({
  initialCategory = "all",
  initialUpdates = [],
}: {
  initialCategory?: UpdateCategorySlug | "all";
  initialUpdates?: RecruitmentUpdate[];
}) {
  const {
    locale,
    readUpdateIds,
    toggleUpdateRead,
    bookmarkedUpdateIds,
    toggleUpdateBookmark,
    trackedExamIds,
  } = useDashboard();

  const [query, setQuery] = React.useState("");
  const [authority, setAuthority] = React.useState("all");
  const [sort, setSort] = React.useState<"latest" | "oldest" | "unread">("latest");
  const [personalizedOnly, setPersonalizedOnly] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = initialUpdates.filter((item) => {
      if (initialCategory !== "all" && item.category !== initialCategory) {
        return false;
      }
      if (authority !== "all" && item.authorityShort !== authority) {
        return false;
      }
      if (personalizedOnly && !trackedExamIds.includes(item.recruitmentId)) {
        return false;
      }
      if (q) {
        const hay = [
          item.title,
          item.titleGu,
          item.authorityShort,
          item.adNumber,
          item.recruitmentTitle,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === "oldest") return a.publishedIso.localeCompare(b.publishedIso);
      if (sort === "unread") {
        const aRead = readUpdateIds.includes(a.id) ? 1 : 0;
        const bRead = readUpdateIds.includes(b.id) ? 1 : 0;
        if (aRead !== bRead) return aRead - bRead;
      }
      return b.publishedIso.localeCompare(a.publishedIso);
    });
  }, [
    initialUpdates,
    initialCategory,
    authority,
    personalizedOnly,
    trackedExamIds,
    query,
    sort,
    readUpdateIds,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const activeCategoryMeta = UPDATE_CATEGORIES.find(
    (c) => c.slug === initialCategory
  );

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={
          activeCategoryMeta
            ? locale === "gu"
              ? activeCategoryMeta.labelGu
              : activeCategoryMeta.label
            : locale === "gu"
              ? "તાજા ભરતી અપડેટ્સ"
              : "Latest Updates"
        }
        description={
          locale === "gu"
            ? "સત્તાવાર નોટિફિકેશન, કોલ લેટર, પરિણામ, આન્સર કી અને સુધારા જાહેરાતો."
            : "Centralized Gujarat government recruitment notices, admit cards, results, answer keys, and corrigenda."
        }
      />

      {/* Category Links */}
      <nav
        aria-label="Update categories"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        <Link
          href="/updates"
          className={cn(
            "shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            initialCategory === "all"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-secondary"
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
                "shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-secondary"
              )}
            >
              {locale === "gu" ? cat.labelGu : cat.label}
            </Link>
          );
        })}
      </nav>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search updates by title, board, or advt. number..."
              aria-label="Search updates"
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40">
              <Select
                value={authority}
                onValueChange={(val) => {
                  setAuthority(val ?? "all");
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by authority">
                  <SelectValue>
                    {authority === "all" ? "All boards" : authority}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All boards</SelectItem>
                  <SelectItem value="GPSC">GPSC</SelectItem>
                  <SelectItem value="GSSSB">GSSSB</SelectItem>
                  <SelectItem value="GPSSB">GPSSB</SelectItem>
                  <SelectItem value="GHC">High Court</SelectItem>
                  <SelectItem value="GPRB">Gujarat Police</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="w-40">
              <Select
                value={sort}
                onValueChange={(val) =>
                  setSort((val ?? "latest") as "latest" | "oldest" | "unread")
                }
              >
                <SelectTrigger aria-label="Sort updates">
                  <SelectValue>
                    {sort === "latest"
                      ? "Latest first"
                      : sort === "oldest"
                        ? "Oldest first"
                        : "Unread first"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">Latest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="unread">Unread first</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
          <Checkbox
            label={`Only my tracked exams (${trackedExamIds.length})`}
            checked={personalizedOnly}
            onCheckedChange={(checked) => {
              setPersonalizedOnly(Boolean(checked));
              setPage(1);
            }}
          />
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {filtered.length} update{filtered.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Updates List */}
      {paginated.length === 0 ? (
        <EmptyState
          title="No updates match your filters"
          description="Try clearing the search query or switching back to All Updates."
          actionLabel="Reset filters"
          onAction={() => {
            setQuery("");
            setAuthority("all");
            setPersonalizedOnly(false);
          }}
        />
      ) : (
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {paginated.map((item) => {
            const isRead = readUpdateIds.includes(item.id);
            const isBookmarked = bookmarkedUpdateIds.includes(item.id);
            const title = locale === "gu" ? item.titleGu : item.title;
            const desc =
              locale === "gu" ? item.shortDescriptionGu : item.shortDescription;

            return (
              <article
                key={item.id}
                className={cn(
                  "flex flex-col gap-3 p-5 transition-colors",
                  !isRead && "bg-accent/25"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{item.authorityShort}</Badge>
                    <Badge variant="info">
                      {locale === "gu" ? item.typeLabelGu : item.typeLabel}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {item.adNumber}
                    </span>
                    {!isRead ? <Badge variant="brass">Unread</Badge> : null}
                  </div>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {item.publishedLabel}
                  </span>
                </div>

                <Link
                  href={`/updates/${item.slug}`}
                  className="text-base font-semibold leading-snug text-foreground hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                >
                  {title}
                </Link>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {desc}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href={`/jobs/${item.recruitmentSlug}`}
                      className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
                    >
                      <span>{item.recruitmentTitle}</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>

                    <a
                      href={item.officialPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-brass-text hover:underline"
                    >
                      <FileText className="size-3.5" aria-hidden="true" />
                      <span>Official PDF</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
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
                      size="icon-sm"
                      aria-pressed={isBookmarked}
                      aria-label={
                        isBookmarked ? "Remove update bookmark" : "Bookmark update"
                      }
                      onClick={() => toggleUpdateBookmark(item.id)}
                    >
                      <Bookmark
                        className={cn(
                          "size-3.5",
                          isBookmarked && "fill-primary text-primary"
                        )}
                        aria-hidden="true"
                      />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {filtered.length > PAGE_SIZE ? (
        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </PageContainer>
  );
}
