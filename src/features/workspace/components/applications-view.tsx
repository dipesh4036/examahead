"use client";

import * as React from "react";
import Link from "next/link";
import {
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
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { Recruitment } from "@/features/jobs/types";
import type { ExamHub } from "@/features/preparation/types";
import { APPLICATION_STAGE_META } from "@/features/workspace/data/mock-workspace";
import type {
  ApplicationStage,
  PersonalApplication,
} from "@/features/workspace/types";

const ALL_STAGES = Object.keys(APPLICATION_STAGE_META) as ApplicationStage[];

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

  const [view, setView] = React.useState<"table" | "kanban">("table");
  const [query, setQuery] = React.useState("");
  const [stageFilter, setStageFilter] = React.useState<ApplicationStage | "all">("all");
  const [authorityFilter, setAuthorityFilter] = React.useState("all");
  const [sort, setSort] = React.useState<"recent" | "title">("recent");
  const [historyApp, setHistoryApp] = React.useState<PersonalApplication | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<PersonalApplication | null>(null);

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
              variant={view === "table" ? "default" : "ghost"}
              onClick={() => setView("table")}
              aria-pressed={view === "table"}
            >
              <Table2 className="size-4" aria-hidden="true" />
              <span>Table</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={view === "kanban" ? "default" : "ghost"}
              onClick={() => setView("kanban")}
              aria-pressed={view === "kanban"}
            >
              <LayoutGrid className="size-4" aria-hidden="true" />
              <span>Kanban</span>
            </Button>
          </div>
        }
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-md border border-dashed border-border bg-card px-4 py-3 text-xs text-muted-foreground"
      >
        <Info className="mt-0.5 size-4 shrink-0 text-brass-text" aria-hidden="true" />
        <span>
          Personal status is manually maintained by you and stored locally for this prototype. Always verify official board status on the recruitment page.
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search applications by title, ad number, or notes..."
            aria-label="Search applications"
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-44">
            <Select
              value={stageFilter}
              onValueChange={(val) =>
                setStageFilter((val ?? "all") as ApplicationStage | "all")
              }
            >
              <SelectTrigger aria-label="Filter by personal stage">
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

          <div className="w-36">
            <Select
              value={authorityFilter}
              onValueChange={(val) => setAuthorityFilter(val ?? "all")}
            >
              <SelectTrigger aria-label="Filter by authority">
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

          <div className="w-36">
            <Select
              value={sort}
              onValueChange={(val) => setSort((val ?? "recent") as "recent" | "title")}
            >
              <SelectTrigger aria-label="Sort applications">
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
          description="Browse recruitment listings and mark exams as Applied to track them here."
          actionLabel="Discover Jobs"
          onAction={() => {
            setQuery("");
            setStageFilter("all");
            setAuthorityFilter("all");
          }}
        />
      ) : view === "table" ? (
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
            {filtered.map((app) => {
              const job = jobs.find((r) => r.id === app.recruitmentId);
              const hub = examHubs.find((h) => h.recruitmentId === app.recruitmentId);
              return (
                <TableRow key={app.id}>
                  <TableCell>
                    <div className="flex min-w-48 flex-col gap-0.5">
                      <Link
                        href={`/jobs/${app.recruitmentSlug}`}
                        className="font-semibold text-foreground hover:text-primary hover:underline"
                      >
                        {locale === "gu" ? app.titleGu : app.title}
                      </Link>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {app.authorityShort} · {app.adNumber}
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

                  <TableCell className="font-mono text-xs tabular-nums">
                    <div className="flex flex-col gap-0.5">
                      <span>Applied: {app.appliedDateIso ?? "—"}</span>
                      <span className="text-muted-foreground">
                        Due: {job?.dates.applicationDeadline.label ?? "Not announced"}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>
                    <Input
                      value={app.notes}
                      onChange={(e) => updateApplicationNotes(app.id, e.target.value)}
                      placeholder="Add personal note..."
                      aria-label={`Personal note for ${app.title}`}
                      className="h-9 min-w-44 text-xs"
                    />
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
                        className="flex flex-col gap-2 rounded-md border border-border bg-card p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="neutral">{app.authorityShort}</Badge>
                          <Badge variant={meta.tone}>{meta.label}</Badge>
                        </div>
                        <Link
                          href={`/jobs/${app.recruitmentSlug}`}
                          className="text-sm font-semibold text-foreground hover:underline"
                        >
                          {locale === "gu" ? app.titleGu : app.title}
                        </Link>
                        {app.notes ? (
                          <p className="text-xs text-muted-foreground">{app.notes}</p>
                        ) : null}
                        <div className="flex items-center justify-between border-t border-border-subtle pt-2">
                          <button
                            type="button"
                            onClick={() => setHistoryApp(app)}
                            className="text-[11px] font-medium text-brass-text hover:underline"
                          >
                            History ({app.history.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            className="text-[11px] font-medium text-danger-foreground hover:underline"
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
