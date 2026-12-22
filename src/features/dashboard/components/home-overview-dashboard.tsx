"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Bookmark, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { RecruitmentDetailPanel } from "@/features/dashboard/components/recruitment-detail-panel";
import type {
  DashboardHomeFeeds,
  DashboardListRow,
} from "@/features/dashboard/types";
import type { Recruitment } from "@/features/jobs/types";

interface HomeOverviewDashboardProps {
  newRecruitments: DashboardListRow[];
  closingSoon: DashboardListRow[];
  upcomingExams: DashboardHomeFeeds["upcomingExams"]["items"];
  latestUpdates: DashboardHomeFeeds["latestUpdates"]["items"];
  initialSavedIds: string[];
  initialSelectedSlug: string | null;
  initialDetail: Recruitment | null;
  isAuthenticated: boolean;
}

function formatShortUrgency(daysRemaining: number | null): string | null {
  if (daysRemaining === null || daysRemaining < 0) return null;
  if (daysRemaining === 0) return "Closes today";
  if (daysRemaining === 1) return "Closes tomorrow";
  if (daysRemaining <= 7) return `${daysRemaining} days left`;
  return null;
}

export function HomeOverviewDashboard({
  newRecruitments,
  closingSoon,
  upcomingExams,
  latestUpdates,
  initialSavedIds,
  initialSelectedSlug,
  initialDetail,
  isAuthenticated,
}: HomeOverviewDashboardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedSlug, setSelectedSlug] = React.useState<string | null>(
    initialSelectedSlug
  );
  const [detail, setDetail] = React.useState<Recruitment | null>(initialDetail);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);

  const [savedIds, setSavedIds] = React.useState<Set<string>>(
    () => new Set(initialSavedIds)
  );
  const savingIdsRef = React.useRef<Set<string>>(new Set());
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const detailAbortRef = React.useRef<AbortController | null>(null);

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
      setDetailError((err as Error).message || "Unable to load recruitment details.");
    } finally {
      if (!controller.signal.aborted) {
        setDetailLoading(false);
      }
    }
  }, []);

  const handleSelectRow = (slug: string) => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      router.push(`/jobs/${slug}?returnTo=${encodeURIComponent(pathname)}`);
      return;
    }
    if (slug !== selectedSlug) {
      setSelectedSlug(slug);
      void fetchDetail(slug);
    }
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
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (wasSaved) next.delete(recruitmentId);
      else next.add(recruitmentId);
      return next;
    });

    try {
      const res = await fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType: "job", resourceId: recruitmentId }),
      });
      if (!res.ok) throw new Error("Failed to save recruitment.");
      const data = (await res.json()) as { saved: boolean };
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (data.saved) next.add(recruitmentId);
        else next.delete(recruitmentId);
        return next;
      });
    } catch (err) {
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

  const handleShare = async () => {
    if (!detail) return;
    const shareUrl = `${window.location.origin}/jobs/${detail.slug}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: detail.title, url: shareUrl });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const renderDiscoveryRows = (rows: DashboardListRow[]) => (
    <ul className="divide-y divide-border">
      {rows.map((row) => {
        const isSelected = row.slug === selectedSlug;
        const isSaved = savedIds.has(row.id);
        const urgency = formatShortUrgency(row.daysRemaining);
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
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <main className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="type-page-heading text-foreground">Home</h1>
        <Link
          href="/jobs"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover"
        >
          <span>Browse all jobs</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Desktop 55% Left Discovery / 45% Right Preview */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* 1. New Recruitments */}
          <section aria-labelledby="home-new-recruitments" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="home-new-recruitments"
                className="type-section-heading text-foreground"
              >
                New Recruitments
              </h2>
              <Link
                href="/jobs"
                className="inline-flex min-h-9 items-center gap-1 type-meta font-medium text-primary hover:underline"
              >
                <span>View all</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <Frame>
              <FramePanel className="p-0">
                {newRecruitments.length > 0 ? (
                  renderDiscoveryRows(newRecruitments)
                ) : (
                  <div className="space-y-3 p-4">
                    <p className="type-body font-medium text-foreground">
                      No verified public recruitments are currently published.
                    </p>
                    <p className="type-meta text-muted-foreground">
                      ExamAhead only publishes recruitment notices after verifying
                      source permissions and official details. Check the{" "}
                      <Link href="/exams/calendar" className="text-primary underline">
                        Exam Calendar
                      </Link>
                      ,{" "}
                      <Link href="/preparation" className="text-primary underline">
                        Study &amp; Preparation Hub
                      </Link>
                      , or{" "}
                      <Link
                        href="/report-incorrect-information"
                        className="text-primary underline"
                      >
                        submit a source update
                      </Link>
                      .
                    </p>
                  </div>
                )}
              </FramePanel>
            </Frame>
          </section>

          {/* 2. Closing Soon */}
          <section aria-labelledby="home-closing-soon" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="home-closing-soon"
                className="type-section-heading text-foreground"
              >
                Closing Soon
              </h2>
              <Link
                href="/jobs?tab=closing_soon"
                className="inline-flex min-h-9 items-center gap-1 type-meta font-medium text-primary hover:underline"
              >
                <span>View all</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <Frame>
              <FramePanel className="p-0">
                {closingSoon.length > 0 ? (
                  renderDiscoveryRows(closingSoon)
                ) : (
                  <p className="p-4 type-meta text-muted-foreground">
                    No open recruitments closing in the next 7 days.
                  </p>
                )}
              </FramePanel>
            </Frame>
          </section>

          {/* 3. Upcoming Exams (Visually Quiet) */}
          <section aria-labelledby="home-upcoming-exams" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="home-upcoming-exams"
                className="type-body font-semibold text-foreground"
              >
                Upcoming Exams
              </h2>
              <Link
                href="/exams/calendar"
                className="inline-flex min-h-9 items-center gap-1 type-meta font-medium text-primary hover:underline"
              >
                <span>View all</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <Frame>
              <FramePanel className="p-0">
                {upcomingExams.length > 0 ? (
                  <ul className="divide-y divide-border">
                    {upcomingExams.slice(0, 4).map((ev) => (
                      <li
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="type-body font-medium text-foreground">
                            {ev.title}
                          </p>
                          <p className="type-caption text-muted-foreground">
                            {ev.authority} · {ev.status}
                          </p>
                        </div>
                        <span className="type-meta font-medium text-foreground tabular-nums">
                          {ev.dateLabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-3 type-meta text-muted-foreground">
                    No upcoming exam dates announced yet.
                  </p>
                )}
              </FramePanel>
            </Frame>
          </section>

          {/* 4. Latest Updates (Visually Quiet) */}
          <section aria-labelledby="home-latest-updates" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="home-latest-updates"
                className="type-body font-semibold text-foreground"
              >
                Latest Updates
              </h2>
              <Link
                href="/updates"
                className="inline-flex min-h-9 items-center gap-1 type-meta font-medium text-primary hover:underline"
              >
                <span>View all</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <Frame>
              <FramePanel className="p-0">
                {latestUpdates.length > 0 ? (
                  <ul className="divide-y divide-border">
                    {latestUpdates.slice(0, 5).map((upd) => (
                      <li key={upd.id}>
                        <Link
                          href={`/updates/${upd.slug}`}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 transition-colors hover:bg-hover"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="type-body font-medium text-foreground">
                              {upd.title}
                            </p>
                            <p className="type-caption text-muted-foreground">
                              {upd.authority} · {upd.publishedLabel}
                            </p>
                          </div>
                          <Badge variant="outline">{upd.typeLabel}</Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-3 type-meta text-muted-foreground">
                    No recent exam updates available.
                  </p>
                )}
              </FramePanel>
            </Frame>
          </section>
        </div>

        {/* Right 45% Sticky Preview (Desktop) */}
        <aside
          aria-label="Selected recruitment preview"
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
            onShare={() => void handleShare()}
            copied={copied}
          />
        </aside>
      </div>
    </main>
  );
}
