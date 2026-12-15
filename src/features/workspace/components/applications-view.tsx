"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  History,
  Info,
  LayoutGrid,
  Search,
  Table2,
  Trash2,
} from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { RecruitmentStatusBadge } from "@/components/shared/status-badges";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
import { APPLICATION_STAGE_META } from "@/config/applications";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { Recruitment } from "@/features/jobs/types";
import type { ExamHub } from "@/features/preparation/types";
import type {
  ApplicationStage,
  PersonalApplication,
} from "@/features/workspace/types";

const ALL_STAGES = Object.keys(APPLICATION_STAGE_META) as ApplicationStage[];
const PAGE_SIZE = 10;

const KANBAN_GROUPS: { title: string; stages: ApplicationStage[] }[] = [
  { title: "Planning & Applied", stages: ["interested", "applied", "fee_paid"] },
  {
    title: "Exam Active",
    stages: ["admit_card_available", "exam_upcoming", "exam_completed"],
  },
  {
    title: "Results & Verification",
    stages: ["awaiting_result", "doc_verification"],
  },
  { title: "Outcomes", stages: ["selected", "not_selected", "withdrawn"] },
];

export function ApplicationsView({
  jobs = [],
  examHubs = [],
}: {
  jobs?: Recruitment[];
  examHubs?: ExamHub[];
}) {
  const {
    locale,
    applications,
    updateApplicationStage,
    updateApplicationNotes,
    removeApplication,
  } = useDashboard();

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const view = searchParams.get("view") === "kanban" ? "kanban" : "table";
  const query = searchParams.get("q") ?? "";
  const rawStage = searchParams.get("stage") ?? "all";
  const stageFilter: ApplicationStage | "all" = ALL_STAGES.includes(
    rawStage as ApplicationStage
  )
    ? (rawStage as ApplicationStage)
    : "all";
  const authorityFilter = searchParams.get("board") ?? "all";
  const sort = searchParams.get("sort") === "title" ? "title" : "recent";
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

  const updateParams = React.useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === "all" || (key === "page" && value === "1") || (key === "view" && value === "table") || (key === "sort" && value === "recent")) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const [historyApp, setHistoryApp] = React.useState<PersonalApplication | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<PersonalApplication | null>(null);
  const [noteDrafts, setNoteDrafts] = React.useState<Record<string, string>>({});

  const commitNote = React.useCallback(
    (app: PersonalApplication) => {
      const draft = noteDrafts[app.id];
      if (draft === undefined || draft === app.notes) return;
      updateApplicationNotes(app.id, draft);
    },
    [noteDrafts, updateApplicationNotes]
  );

  const stats = React.useMemo(() => {
    const activeCount = applications.filter((a) =>
      ["applied", "fee_paid"].includes(a.stage)
    ).length;
    const examActiveCount = applications.filter((a) =>
      ["admit_card_available", "exam_upcoming", "doc_verification"].includes(a.stage)
    ).length;
    const outcomeCount = applications.filter((a) =>
      ["selected", "not_selected", "awaiting_result"].includes(a.stage)
    ).length;
    return {
      total: applications.length,
      activeCount,
      examActiveCount,
      outcomeCount,
    };
  }, [applications]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications
      .filter((app) => {
        if (stageFilter !== "all" && app.stage !== stageFilter) return false;
        if (authorityFilter !== "all" && app.authorityShort !== authorityFilter) {
          return false;
        }
        if (q) {
          const hay = [app.title, app.titleGu, app.authorityShort, app.adNumber, app.notes]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        sort === "title"
          ? a.title.localeCompare(b.title)
          : (b.appliedDateIso ?? "0000").localeCompare(a.appliedDateIso ?? "0000")
      );
  }, [applications, authorityFilter, query, sort, stageFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const hasFilters = Boolean(query.trim()) || stageFilter !== "all" || authorityFilter !== "all";

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "મારી અરજીઓ" : "My Applications"}
        description={
          locale === "gu"
            ? "તમારી વ્યક્તિગત અરજીની સ્થિતિ, નોંધો અને પરીક્ષા તારીખોનું સંચાલન કરો."
            : "Personal recruitment tracker. Manual application stages are separate from official board status."
        }
        actions={
          <div className="inline-flex rounded-md border border-border bg-secondary p-0.5">
            <Button
              type="button"
              size="sm"
              className="min-h-10 sm:min-h-8"
              variant={view === "table" ? "default" : "ghost"}
              onClick={() => updateParams({ view: "table" })}
              aria-pressed={view === "table"}
            >
              <Table2 className="size-4" aria-hidden="true" />
              <span>Table</span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="min-h-10 sm:min-h-8"
              variant={view === "kanban" ? "default" : "ghost"}
              onClick={() => updateParams({ view: "kanban" })}
              aria-pressed={view === "kanban"}
            >
              <LayoutGrid className="size-4" aria-hidden="true" />
              <span>Kanban</span>
            </Button>
          </div>
        }
      />

      {applications.length === 0 && !hasFilters ? (
        <EmptyState
          title="No applications tracked yet"
          description="Browse open recruitments and mark exams as Applied to track stages, deadlines, and personal notes."
          actionLabel="Discover Jobs"
          onAction={() => router.push("/jobs")}
        />
      ) : (
        <>
          {/* Editorial summary strip */}
          <div className="grid grid-cols-2 divide-x divide-y divide-border rounded-lg border border-border bg-card sm:grid-cols-4 sm:divide-y-0">
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <span className="text-xs text-muted-foreground">Tracked</span>
          <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
            {stats.total}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <span className="text-xs text-muted-foreground">Applied &amp; Fee Paid</span>
          <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
            {stats.activeCount}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <span className="text-xs text-muted-foreground">Exam &amp; Verification</span>
          <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
            {stats.examActiveCount}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <span className="text-xs text-muted-foreground">Results &amp; Outcomes</span>
          <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
            {stats.outcomeCount}
          </span>
        </div>
      </div>

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-md border border-dashed border-border bg-card px-4 py-3 text-xs text-muted-foreground"
      >
        <Info className="mt-0.5 size-4 shrink-0 text-brass-text" aria-hidden="true" />
        <span>
          Personal stage and notes are saved to your ExamAhead account. Always verify official board status on the recruitment portal.
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => updateParams({ q: e.target.value, page: "1" })}
            placeholder="Search applications by title, ad number, or notes..."
            aria-label="Search applications"
            className="min-h-11 pl-10 text-base sm:min-h-10 sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-44">
            <Select
              value={stageFilter}
              onValueChange={(val) =>
                updateParams({ stage: val ?? "all", page: "1" })
              }
            >
              <SelectTrigger aria-label="Filter by personal stage" className="min-h-11 sm:min-h-10">
                <SelectValue>
                  {stageFilter === "all"
                    ? "All stages"
                    : APPLICATION_STAGE_META[stageFilter].label}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All stages</SelectItem>
                {ALL_STAGES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {APPLICATION_STAGE_META[st].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-[calc(50%-0.25rem)] sm:w-36">
            <Select
              value={authorityFilter}
              onValueChange={(val) =>
                updateParams({ board: val ?? "all", page: "1" })
              }
            >
              <SelectTrigger aria-label="Filter by authority" className="min-h-11 sm:min-h-10">
                <SelectValue>
                  {authorityFilter === "all" ? "All boards" : authorityFilter}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All boards</SelectItem>
                <SelectItem value="GPSC">GPSC</SelectItem>
                <SelectItem value="GSSSB">GSSSB</SelectItem>
                <SelectItem value="GPSSB">GPSSB</SelectItem>
                <SelectItem value="GHC">GHC</SelectItem>
                <SelectItem value="GPRB">GPRB</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-[calc(50%-0.25rem)] sm:w-36">
            <Select
              value={sort}
              onValueChange={(val) =>
                updateParams({ sort: val ?? "recent", page: "1" })
              }
            >
              <SelectTrigger aria-label="Sort applications" className="min-h-11 sm:min-h-10">
                <SelectValue>
                  {sort === "recent" ? "Most recent" : "Exam title"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Most recent</SelectItem>
                <SelectItem value="title">Exam title</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No applications match your filters"
              description="Adjust or clear your search and stage filters to view tracked applications."
              actionLabel="Clear filters"
              onAction={() => updateParams({ q: null, stage: null, board: null, page: "1" })}
            />
          ) : view === "table" ? (
        <div className="flex flex-col gap-4">
          {/* Mobile stacked cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {paginated.map((app) => {
              const job = jobs.find((r) => r.id === app.recruitmentId);
              const hub = examHubs.find((h) => h.recruitmentId === app.recruitmentId);
              const noteVal = noteDrafts[app.id] ?? app.notes;
              const noteDirty = noteDrafts[app.id] !== undefined && noteDrafts[app.id] !== app.notes;
              return (
                <div
                  key={app.id}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <Link
                        href={`/jobs/${app.recruitmentSlug}`}
                        className="text-sm font-semibold text-foreground hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {locale === "gu" ? app.titleGu : app.title}
                      </Link>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {app.authorityShort} · {app.adNumber || "—"}
                      </span>
                    </div>
                    {job ? (
                      <RecruitmentStatusBadge status={job.status} />
                    ) : (
                      <Badge variant="neutral">Unknown</Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-y border-border-subtle py-2.5 text-xs">
                    <div>
                      <span className="text-muted-foreground">Applied: </span>
                      <span className="font-mono text-foreground tabular-nums">
                        {app.appliedDateIso ?? "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Due: </span>
                      <span className="font-mono text-foreground tabular-nums">
                        {job?.dates.applicationDeadline.label ?? "Not announced"}
                      </span>
                    </div>
                  </div>

                  <Select
                    value={app.stage}
                    onValueChange={(val) => {
                      if (val) updateApplicationStage(app.id, val as ApplicationStage);
                    }}
                  >
                    <SelectTrigger aria-label={`Update stage for ${app.title}`} className="min-h-11">
                      <SelectValue>
                        {APPLICATION_STAGE_META[app.stage].label}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {ALL_STAGES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {APPLICATION_STAGE_META[st].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="flex items-center gap-2">
                    <Input
                      value={noteVal}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                      onBlur={() => commitNote(app)}
                      placeholder="Add personal note..."
                      aria-label={`Personal note for ${app.title}`}
                      className="min-h-11 flex-1 text-base"
                    />
                    {noteDirty ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="min-h-11 min-w-11 shrink-0"
                        aria-label={`Save note for ${app.title}`}
                        onClick={() => commitNote(app)}
                      >
                        <Check className="size-4" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {hub ? (
                      <Link
                        href={`/exams/${hub.slug}`}
                        className="text-xs font-medium text-brass-text hover:underline"
                      >
                        Open Exam Hub
                      </Link>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        aria-label={`View history for ${app.title}`}
                        onClick={() => setHistoryApp(app)}
                      >
                        <History className="size-4" aria-hidden="true" />
                        <span>History</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="min-h-11 min-w-11"
                        aria-label={`Remove ${app.title}`}
                        onClick={() => setDeleteTarget(app)}
                      >
                        <Trash2 className="size-4 text-danger-foreground" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Recruitment</TableHead>
                  <TableHead>Official Status</TableHead>
                  <TableHead>Personal Stage (Manual)</TableHead>
                  <TableHead>Applied / Deadline</TableHead>
                  <TableHead>Personal Notes</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.map((app) => {
                  const job = jobs.find((r) => r.id === app.recruitmentId);
                  const hub = examHubs.find((h) => h.recruitmentId === app.recruitmentId);
                  const noteVal = noteDrafts[app.id] ?? app.notes;
                  const noteDirty =
                    noteDrafts[app.id] !== undefined && noteDrafts[app.id] !== app.notes;
                  return (
                    <TableRow key={app.id}>
                      <TableCell>
                        <div className="flex min-w-48 flex-col gap-0.5">
                          <Link
                            href={`/jobs/${app.recruitmentSlug}`}
                            className="font-semibold text-foreground hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {locale === "gu" ? app.titleGu : app.title}
                          </Link>
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            {app.authorityShort} · {app.adNumber || "—"}
                          </span>
                          {hub ? (
                            <Link
                              href={`/exams/${hub.slug}`}
                              className="text-[11px] font-medium text-brass-text hover:underline"
                            >
                              Open Exam Hub
                            </Link>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell>
                        {job ? (
                          <RecruitmentStatusBadge status={job.status} />
                        ) : (
                          <Badge variant="neutral">Unknown</Badge>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="w-44">
                          <Select
                            value={app.stage}
                            onValueChange={(val) => {
                              if (val) updateApplicationStage(app.id, val as ApplicationStage);
                            }}
                          >
                            <SelectTrigger aria-label={`Update stage for ${app.title}`}>
                              <SelectValue>
                                {APPLICATION_STAGE_META[app.stage].label}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {ALL_STAGES.map((st) => (
                                <SelectItem key={st} value={st}>
                                  {APPLICATION_STAGE_META[st].label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>

                      <TableCell className="text-xs">
                        <div className="flex flex-col gap-0.5">
                          <div>
                            <span className="text-muted-foreground">Applied: </span>
                            <span className="font-mono text-foreground tabular-nums">
                              {app.appliedDateIso ?? "—"}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Due: </span>
                            <span className="font-mono text-muted-foreground tabular-nums">
                              {job?.dates.applicationDeadline.label ?? "Not announced"}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Input
                            value={noteVal}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [app.id]: e.target.value,
                              }))
                            }
                            onBlur={() => commitNote(app)}
                            placeholder="Add personal note..."
                            aria-label={`Personal note for ${app.title}`}
                            className="h-9 min-w-44 text-xs"
                          />
                          {noteDirty ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              aria-label={`Save note for ${app.title}`}
                              onClick={() => commitNote(app)}
                            >
                              <Check className="size-3.5" aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            aria-label={`View history for ${app.title}`}
                            onClick={() => setHistoryApp(app)}
                          >
                            <History className="size-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            aria-label={`Remove ${app.title}`}
                            onClick={() => setDeleteTarget(app)}
                          >
                            <Trash2 className="size-3.5 text-danger-foreground" aria-hidden="true" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span>
                Page <span className="font-mono tabular-nums">{safePage}</span> of{" "}
                <span className="font-mono tabular-nums">{totalPages}</span> (
                <span className="font-mono tabular-nums">{filtered.length}</span> total)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-10 sm:min-h-8"
                  disabled={safePage <= 1}
                  onClick={() => updateParams({ page: String(safePage - 1) })}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-10 sm:min-h-8"
                  disabled={safePage >= totalPages}
                  onClick={() => updateParams({ page: String(safePage + 1) })}
                >
                  <span>Next</span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {KANBAN_GROUPS.map((group) => {
            const groupApps = filtered.filter((a) => group.stages.includes(a.stage));
            return (
              <div
                key={group.title}
                className="flex flex-col gap-3 rounded-lg border border-border bg-secondary/40 p-3.5"
              >
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h2 className="text-xs font-semibold text-foreground">
                    {group.title}
                  </h2>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {groupApps.length}
                  </span>
                </div>
                {groupApps.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    No applications
                  </p>
                ) : (
                  groupApps.map((app) => {
                    const meta = APPLICATION_STAGE_META[app.stage];
                    return (
                      <div
                        key={app.id}
                        className="flex flex-col gap-2.5 rounded-md border border-border bg-card p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="neutral">{app.authorityShort}</Badge>
                          <Badge variant={meta.tone}>{meta.label}</Badge>
                        </div>
                        <Link
                          href={`/jobs/${app.recruitmentSlug}`}
                          className="text-sm font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {locale === "gu" ? app.titleGu : app.title}
                        </Link>
                        {app.notes ? (
                          <p className="text-xs text-muted-foreground">{app.notes}</p>
                        ) : null}
                        <Select
                          value={app.stage}
                          onValueChange={(val) => {
                            if (val) updateApplicationStage(app.id, val as ApplicationStage);
                          }}
                        >
                          <SelectTrigger
                            aria-label={`Change stage for ${app.title}`}
                            className="h-9 text-xs"
                          >
                            <SelectValue>{meta.label}</SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {ALL_STAGES.map((st) => (
                              <SelectItem key={st} value={st}>
                                {APPLICATION_STAGE_META[st].label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <div className="flex items-center justify-between border-t border-border-subtle pt-1.5">
                          <button
                            type="button"
                            onClick={() => setHistoryApp(app)}
                            className="inline-flex min-h-11 items-center rounded px-1.5 text-xs font-medium text-brass-text transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 sm:min-h-8"
                          >
                            History (<span className="font-mono tabular-nums">{app.history.length}</span>)
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            className="inline-flex min-h-11 items-center rounded px-1.5 text-xs font-medium text-danger-foreground transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 sm:min-h-8"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* History Dialog */}
      <Dialog open={Boolean(historyApp)} onOpenChange={(o) => !o && setHistoryApp(null)}>
        <DialogContent closeLabel="Close application history">
          {historyApp ? (
            <>
              <DialogHeader>
                <DialogTitle>Application History</DialogTitle>
                <DialogDescription>{historyApp.title}</DialogDescription>
              </DialogHeader>
              <DialogBody className="flex flex-col gap-3">
                {historyApp.history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-start justify-between gap-3 rounded-md border border-border bg-background p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {APPLICATION_STAGE_META[h.stage].label}
                      </p>
                      <p className="text-muted-foreground">{h.note}</p>
                    </div>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {h.dateIso}
                    </span>
                  </div>
                ))}
              </DialogBody>
              <DialogFooter>
                <DialogClose render={<Button variant="outline">Close</Button>} />
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <DialogContent closeLabel="Cancel removal">
          {deleteTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Remove Application?</DialogTitle>
                <DialogDescription>
                  This removes &ldquo;{deleteTarget.title}&rdquo; from your personal tracker.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline">Cancel</Button>} />
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    removeApplication(deleteTarget.id);
                    setDeleteTarget(null);
                  }}
                >
                  Remove
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
