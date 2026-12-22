"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ExternalLink,
  Search,
  X,
} from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge, type BadgeProps } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Switch } from "@/components/reui/switch";
import type { Recruitment } from "@/features/jobs/types";
import type { EligibilityState, RecruitmentStatus } from "@/lib/domain-types";

export type SavedJobsLanguage = "en" | "gu";
type StatusFilter = "all" | "open" | "closed" | "eligible";

export interface SavedJobsClientProps {
  initialJobs: Recruitment[];
  initialApplicationStages: Record<string, string>;
  initialTrackedIds: string[];
  initialLanguage?: SavedJobsLanguage;
}

const COPY = {
  en: {
    pageTitle: "Saved Jobs",
    pageSubtitle:
      "Track bookmarked recruitments, check deadlines and eligibility, and manage exam reminders.",
    searchLabel: "Search saved jobs",
    searchPlaceholder: "Search by title, board, or Advt No...",
    clearSearch: "Clear search",
    filterAll: "All",
    filterOpen: "Open",
    filterClosed: "Closed",
    filterEligible: "Eligible",
    advtNo: "Advt No.",
    deadline: "Deadline",
    notAnnounced: "Not announced",
    closesToday: "Closes today",
    closesTomorrow: "Closes tomorrow",
    daysLeft: (n: number) => `${n} days left`,
    reminderLabel: "Exam reminder",
    reminderOn: "Reminder on",
    reminderOff: "Reminder off",
    removeBookmark: "Saved",
    resaveBookmark: "Re-save",
    removedNotice: "Bookmark removed. Click Re-save to keep it.",
    viewDetails: "View details",
    emptyTitle: "No saved jobs yet",
    emptyDescription:
      "Bookmark recruitments from the jobs directory to track deadlines, eligibility, and reminders here.",
    browseJobs: "Browse jobs",
    noMatchTitle: "No matching saved jobs",
    noMatchDescription:
      "Try clearing your search or switching the status filter.",
    resetFilters: "Reset filters",
    errorTitle: "Action failed",
    retry: "Dismiss",
    langToggle: "ગુજરાતી",
    langToggleAria: "Switch labels to Gujarati",
    stagePrefix: "Stage",
  },
  gu: {
    pageTitle: "સાચવેલી ભરતીઓ",
    pageSubtitle:
      "સાચવેલી ભરતીઓ, અંતિમ તારીખ, પાત્રતા અને પરીક્ષા રિમાઇન્ડર્સ અહીં મેનેજ કરો.",
    searchLabel: "સાચવેલી ભરતીઓ શોધો",
    searchPlaceholder: "શીર્ષક, બોર્ડ અથવા જાહેરાત ક્રમાંક દ્વારા શોધો...",
    clearSearch: "શોધ સાફ કરો",
    filterAll: "બધી",
    filterOpen: "ખુલ્લી",
    filterClosed: "બંધ",
    filterEligible: "પાત્ર",
    advtNo: "જાહેરાત ક્ર.",
    deadline: "અંતિમ તારીખ",
    notAnnounced: "જાહેર કરેલ નથી",
    closesToday: "આજે અંતિમ દિવસ",
    closesTomorrow: "આવતીકાલે અંતિમ દિવસ",
    daysLeft: (n: number) => `${n} દિવસ બાકી`,
    reminderLabel: "પરીક્ષા રિમાઇન્ડર",
    reminderOn: "રિમાઇન્ડર ચાલુ",
    reminderOff: "રિમાઇન્ડર બંધ",
    removeBookmark: "સાચવેલ",
    resaveBookmark: "ફરી સાચવો",
    removedNotice: "બુકમાર્ક દૂર કર્યું. રાખવા માટે ફરી સાચવો પર ક્લિક કરો.",
    viewDetails: "વિગતો જુઓ",
    emptyTitle: "હજી કોઈ ભરતી સાચવી નથી",
    emptyDescription:
      "અંતિમ તારીખ, પાત્રતા અને રિમાઇન્ડર્સ ટ્રેક કરવા માટે ભરતી ડિરેક્ટરીમાંથી ભરતીઓ બુકમાર્ક કરો.",
    browseJobs: "ભરતીઓ જુઓ",
    noMatchTitle: "કોઈ મેળ ખાતી સાચવેલી ભરતી મળી નથી",
    noMatchDescription:
      "તમારી શોધ સાફ કરો અથવા સ્ટેટસ ફિલ્ટર બદલો.",
    resetFilters: "ફિલ્ટર રીસેટ કરો",
    errorTitle: "ક્રિયા નિષ્ફળ ગઈ",
    retry: "બંધ કરો",
    langToggle: "EN",
    langToggleAria: "Switch labels to English",
    stagePrefix: "તબક્કો",
  },
} as const;

const STATUS_LABELS: Record<
  RecruitmentStatus,
  { en: string; gu: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  open: { en: "Open", gu: "ખુલ્લી", variant: "success-light" },
  closing_soon: { en: "Closing Soon", gu: "ટૂંક સમયમાં બંધ", variant: "warning-light" },
  upcoming: { en: "Upcoming", gu: "આગામી", variant: "info-light" },
  closed: { en: "Closed", gu: "બંધ", variant: "secondary" },
  postponed: { en: "Postponed", gu: "મોકૂફ", variant: "warning-light" },
  cancelled: { en: "Cancelled", gu: "રદ", variant: "destructive-light" },
};

const ELIGIBILITY_LABELS: Record<
  EligibilityState,
  { en: string; gu: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  eligible: { en: "Eligible", gu: "પાત્ર", variant: "success-light" },
  not_eligible: { en: "Not Eligible", gu: "અપાત્ર", variant: "destructive-light" },
  needs_verification: {
    en: "Needs Verification",
    gu: "ચકાસણી જરૂરી",
    variant: "warning-light",
  },
};

const STAGE_LABELS: Record<
  string,
  { en: string; gu: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  interested: { en: "Interested", gu: "રસ ધરાવતા", variant: "info-light" },
  applied: { en: "Applied", gu: "અરજી કરી", variant: "primary-light" },
  admit_card: { en: "Admit Card", gu: "કોલ લેટર", variant: "info-light" },
  exam_appeared: { en: "Exam Appeared", gu: "પરીક્ષા આપી", variant: "secondary" },
  result_awaited: { en: "Result Awaited", gu: "પરિણામ બાકી", variant: "warning-light" },
  selected: { en: "Selected", gu: "પસંદગી પામ્યા", variant: "success-light" },
  rejected: { en: "Not Selected", gu: "પસંદગી નથી", variant: "destructive-light" },
};

function formatStageLabel(stage: string) {
  const normalized = stage.trim().toLowerCase();
  const known = STAGE_LABELS[normalized];
  if (known) return known;
  const fallback = stage
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    en: fallback,
    gu: fallback,
    variant: "info-light" as const,
  };
}

function isOpenStatus(status: RecruitmentStatus): boolean {
  return status === "open" || status === "closing_soon";
}

function isClosedStatus(status: RecruitmentStatus): boolean {
  return status === "closed" || status === "cancelled" || status === "postponed";
}

export function SavedJobsClient({
  initialJobs,
  initialApplicationStages,
  initialTrackedIds,
  initialLanguage = "en",
}: SavedJobsClientProps) {
  const [lang, setLang] = React.useState<SavedJobsLanguage>(initialLanguage);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");

  const [savedIds, setSavedIds] = React.useState<Set<string>>(
    () => new Set(initialJobs.map((j) => j.id))
  );
  const [trackedIds, setTrackedIds] = React.useState<Set<string>>(
    () => new Set(initialTrackedIds)
  );
  const [pendingBookmarkIds, setPendingBookmarkIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const [pendingTrackIds, setPendingTrackIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const [actionError, setActionError] = React.useState<string | null>(null);

  const t = COPY[lang];

  const counts = React.useMemo(() => {
    let open = 0;
    let closed = 0;
    let eligible = 0;
    for (const job of initialJobs) {
      if (isOpenStatus(job.status)) open += 1;
      if (isClosedStatus(job.status)) closed += 1;
      if (job.eligibility.overallStatus === "eligible") eligible += 1;
    }
    return {
      all: initialJobs.length,
      open,
      closed,
      eligible,
    };
  }, [initialJobs]);

  const filteredJobs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialJobs.filter((job) => {
      if (statusFilter === "open" && !isOpenStatus(job.status)) return false;
      if (statusFilter === "closed" && !isClosedStatus(job.status)) return false;
      if (
        statusFilter === "eligible" &&
        job.eligibility.overallStatus !== "eligible"
      ) {
        return false;
      }

      if (!q) return true;
      const haystack = [
        job.title,
        job.titleGu,
        job.authority,
        job.authorityShort,
        job.department,
        job.departmentGu,
        job.adNumber,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [initialJobs, searchQuery, statusFilter]);

  const handleToggleBookmark = async (recruitmentId: string) => {
    if (pendingBookmarkIds.has(recruitmentId)) return;
    setActionError(null);
    setPendingBookmarkIds((prev) => new Set(prev).add(recruitmentId));

    try {
      const res = await fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceType: "job",
          resourceId: recruitmentId,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        saved?: boolean;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Could not update bookmark.");
      }
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (data.saved) next.add(recruitmentId);
        else next.delete(recruitmentId);
        return next;
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update bookmark."
      );
    } finally {
      setPendingBookmarkIds((prev) => {
        const next = new Set(prev);
        next.delete(recruitmentId);
        return next;
      });
    }
  };

  const handleToggleReminder = async (recruitmentId: string) => {
    if (pendingTrackIds.has(recruitmentId)) return;
    setActionError(null);
    setPendingTrackIds((prev) => new Set(prev).add(recruitmentId));

    try {
      const res = await fetch("/api/workspace/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceType: "tracked_exam",
          resourceId: recruitmentId,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        saved?: boolean;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Could not update exam reminder.");
      }
      setTrackedIds((prev) => {
        const next = new Set(prev);
        if (data.saved) next.add(recruitmentId);
        else next.delete(recruitmentId);
        return next;
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update exam reminder."
      );
    } finally {
      setPendingTrackIds((prev) => {
        const next = new Set(prev);
        next.delete(recruitmentId);
        return next;
      });
    }
  };

  const filterOptions: Array<{
    key: StatusFilter;
    label: string;
    count: number;
  }> = [
    { key: "all", label: t.filterAll, count: counts.all },
    { key: "open", label: t.filterOpen, count: counts.open },
    { key: "closed", label: t.filterClosed, count: counts.closed },
    { key: "eligible", label: t.filterEligible, count: counts.eligible },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="type-page-heading text-foreground">{t.pageTitle}</h1>
          <p className="text-sm text-muted-foreground">{t.pageSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setLang((prev) => (prev === "en" ? "gu" : "en"))}
          aria-label={t.langToggleAria}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-hover active:bg-active"
        >
          {t.langToggle}
        </button>
      </div>

      {actionError ? (
        <Alert variant="destructive">
          <AlertTitle>{t.errorTitle}</AlertTitle>
          <AlertDescription className="flex w-full flex-wrap items-center justify-between gap-2">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="inline-flex min-h-11 items-center rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-hover"
            >
              {t.retry}
            </button>
          </AlertDescription>
        </Alert>
      ) : null}

      {initialJobs.length === 0 ? (
        <Frame>
          <FrameHeader>
            <FrameTitle>{t.emptyTitle}</FrameTitle>
            <FrameDescription>{t.emptyDescription}</FrameDescription>
          </FrameHeader>
          <FramePanel>
            <Link
              href="/jobs"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active"
            >
              <Bookmark className="size-4 shrink-0" aria-hidden="true" />
              <span>{t.browseJobs}</span>
            </Link>
          </FramePanel>
        </Frame>
      ) : (
        <>
          <Frame>
            <FramePanel className="flex flex-col gap-3">
              <div className="relative flex min-w-0 items-center">
                <Search
                  className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={t.searchLabel}
                  placeholder={t.searchPlaceholder}
                  className="min-h-11 w-full min-w-0 rounded-md border border-border bg-background py-2 pr-11 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={t.clearSearch}
                    className="absolute right-0 inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div
                role="group"
                aria-label="Filter saved jobs by status"
                className="flex flex-wrap items-center gap-2"
              >
                {filterOptions.map((opt) => {
                  const active = statusFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(opt.key)}
                      className={cn(
                        "inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors",
                        active
                          ? "border-primary bg-selected text-selected-foreground"
                          : "border-border bg-card text-foreground hover:bg-hover active:bg-active"
                      )}
                    >
                      <span>{opt.label}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </FramePanel>
          </Frame>

          {filteredJobs.length === 0 ? (
            <Frame>
              <FrameHeader>
                <FrameTitle>{t.noMatchTitle}</FrameTitle>
                <FrameDescription>{t.noMatchDescription}</FrameDescription>
              </FrameHeader>
              <FramePanel>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }}
                  className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
                >
                  {t.resetFilters}
                </button>
              </FramePanel>
            </Frame>
          ) : (
            <ul className="flex min-w-0 flex-col gap-4" aria-label={t.pageTitle}>
              {filteredJobs.map((job) => {
                const statusMeta = STATUS_LABELS[job.status];
                const eligibilityMeta =
                  ELIGIBILITY_LABELS[job.eligibility.overallStatus];
                const rawStage = initialApplicationStages[job.id];
                const stageMeta = rawStage
                  ? formatStageLabel(rawStage)
                  : null;
                const isSaved = savedIds.has(job.id);
                const isTracked = trackedIds.has(job.id);
                const isSavingBookmark = pendingBookmarkIds.has(job.id);
                const isSavingTrack = pendingTrackIds.has(job.id);

                const localizedTitle =
                  lang === "gu" && job.titleGu ? job.titleGu : job.title;
                const localizedDept =
                  lang === "gu" && job.departmentGu
                    ? job.departmentGu
                    : job.department;
                const deadlineLabel =
                  job.dates.applicationDeadline.label ?? t.notAnnounced;
                const days = job.dates.daysRemaining;
                const urgencyText =
                  days === null || days < 0 || isClosedStatus(job.status)
                    ? null
                    : days === 0
                      ? t.closesToday
                      : days === 1
                        ? t.closesTomorrow
                        : days <= 7
                          ? t.daysLeft(days)
                          : null;

                return (
                  <li key={job.id} className="min-w-0 list-none">
                    <Frame>
                      <FrameHeader className="gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="primary-light">
                            {job.authorityShort}
                          </Badge>
                          <Badge variant={statusMeta.variant}>
                            {statusMeta[lang]}
                          </Badge>
                          <Badge variant={eligibilityMeta.variant}>
                            {eligibilityMeta[lang]}
                          </Badge>
                          {stageMeta ? (
                            <Badge variant={stageMeta.variant}>
                              {t.stagePrefix}: {stageMeta[lang]}
                            </Badge>
                          ) : null}
                        </div>

                        <FrameTitle className="min-w-0 break-words">
                          <Link
                            href={`/jobs/${job.slug}`}
                            className="inline-flex min-h-11 items-center text-foreground transition-colors hover:text-primary"
                          >
                            {localizedTitle}
                          </Link>
                        </FrameTitle>

                        <FrameDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <span className="break-words">{localizedDept}</span>
                          <span className="tabular-nums">
                            {t.advtNo}: {job.adNumber}
                          </span>
                        </FrameDescription>
                      </FrameHeader>

                      <FramePanel className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                            <Calendar
                              className="size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span>
                              {t.deadline}:{" "}
                              <strong className="font-medium text-foreground tabular-nums">
                                {deadlineLabel}
                              </strong>
                            </span>
                            {urgencyText ? (
                              <Badge variant="warning-light">{urgencyText}</Badge>
                            ) : null}
                          </div>
                        </div>

                        {!isSaved ? (
                          <Alert variant="info">
                            <AlertDescription>{t.removedNotice}</AlertDescription>
                          </Alert>
                        ) : null}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground">
                            <Bell
                              className="size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span>
                              {t.reminderLabel} (
                              {isTracked ? t.reminderOn : t.reminderOff})
                            </span>
                            <Switch
                              checked={isTracked}
                              disabled={isSavingTrack}
                              onCheckedChange={() =>
                                void handleToggleReminder(job.id)
                              }
                              aria-label={`${t.reminderLabel}: ${localizedTitle}`}
                            />
                          </label>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isSavingBookmark}
                              aria-pressed={isSaved}
                              onClick={() => void handleToggleBookmark(job.id)}
                              className={cn(
                                "inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors disabled:opacity-50",
                                isSaved
                                  ? "border-primary/30 bg-accent text-accent-foreground hover:bg-hover"
                                  : "border-border bg-card text-foreground hover:bg-hover active:bg-active"
                              )}
                            >
                              {isSaved ? (
                                <BookmarkCheck
                                  className="size-4 shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Bookmark
                                  className="size-4 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                {isSaved ? t.removeBookmark : t.resaveBookmark}
                              </span>
                            </button>

                            <Link
                              href={`/jobs/${job.slug}`}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
                            >
                              <span>{t.viewDetails}</span>
                              <ExternalLink
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                              />
                            </Link>
                          </div>
                        </div>
                      </FramePanel>
                    </Frame>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
