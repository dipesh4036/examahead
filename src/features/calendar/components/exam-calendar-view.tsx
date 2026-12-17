"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EventDetailDrawer,
  STATUS_BADGE,
  TYPE_LABELS,
} from "@/features/calendar/components/event-detail-drawer";
import {
  parseCalendarSearchParams,
  serializeCalendarSearchParams,
  type CalendarFilterState,
  type CalendarViewMode,
} from "@/features/calendar/query";
import type {
  CalendarEventType,
  ExamCalendarEvent,
} from "@/features/calendar/types";
import { detectExamClashes } from "@/features/calendar/utils/clash";
import {
  downloadIcsFile,
  generateIcsContent,
} from "@/features/calendar/utils/ics";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import {
  diffDaysIst,
  formatIstShortDate,
  getIstMonthMeta,
  getIstWeekMeta,
  shiftMonth,
  shiftWeek,
} from "@/lib/dates";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface ExamCalendarViewProps {
  initialEvents?: ExamCalendarEvent[];
  todayIstIso: string;
  isAuthenticated?: boolean;
  requiresAuthForFilter?: "tracked" | null;
}

export function ExamCalendarView({
  initialEvents = [],
  todayIstIso,
  isAuthenticated = false,
  requiresAuthForFilter = null,
}: ExamCalendarViewProps) {
  const { locale, trackedExamIds, toggleTrackedExam } = useDashboard();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const state = React.useMemo<CalendarFilterState>(
    () => parseCalendarSearchParams(searchParams, todayIstIso),
    [searchParams, todayIstIso],
  );

  const [selectedEvent, setSelectedEvent] =
    React.useState<ExamCalendarEvent | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const activeFilterCount =
    (state.authority !== "all" ? 1 : 0) +
    (state.type !== "all" ? 1 : 0) +
    (state.trackedOnly ? 1 : 0);

  const hasExplicitView = searchParams.has("view");

  const updateState = React.useCallback(
    (patch: Partial<CalendarFilterState>) => {
      const next: CalendarFilterState = { ...state, ...patch };
      const params = serializeCalendarSearchParams(next, todayIstIso);
      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [state, todayIstIso, pathname, router],
  );

  const [yearNum, monthNum] = state.month.split("-").map(Number);
  const activeMonth = React.useMemo(
    () => getIstMonthMeta(yearNum, monthNum - 1, locale),
    [yearNum, monthNum, locale],
  );

  const activeWeek = React.useMemo(
    () => getIstWeekMeta(state.date, locale),
    [state.date, locale],
  );

  const sortedEvents = React.useMemo(() => {
    return [...initialEvents].sort((a, b) => {
      const d = a.dateIso.localeCompare(b.dateIso);
      return d !== 0 ? d : a.id.localeCompare(b.id);
    });
  }, [initialEvents]);

  const { confirmedClashIds, sameDayConflictIds } = React.useMemo(
    () => detectExamClashes(sortedEvents),
    [sortedEvents],
  );

  const nextExam = React.useMemo(() => {
    return sortedEvents.find(
      (ev) =>
        ev.type === "exam" &&
        ev.status !== "cancelled" &&
        ev.status !== "postponed" &&
        ev.dateIso >= todayIstIso,
    );
  }, [sortedEvents, todayIstIso]);

  const nextExamDays = nextExam
    ? diffDaysIst(nextExam.dateIso, todayIstIso)
    : null;

  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, ExamCalendarEvent[]>();
    for (const ev of sortedEvents) {
      const list = map.get(ev.dateIso) ?? [];
      list.push(ev);
      map.set(ev.dateIso, list);
    }
    return map;
  }, [sortedEvents]);

  const currentUrl = React.useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  const handleNavigate = (delta: number) => {
    if (state.view === "week") {
      const nextDate = shiftWeek(state.date, delta);
      updateState({ date: nextDate, month: nextDate.slice(0, 7) });
    } else {
      const shifted = shiftMonth(activeMonth.year, activeMonth.monthIndex, delta);
      const ym = `${shifted.year}-${String(shifted.monthIndex + 1).padStart(2, "0")}`;
      updateState({ month: ym, date: `${ym}-01` });
    }
  };

  const handleToday = () => {
    updateState({
      month: todayIstIso.slice(0, 7),
      date: todayIstIso,
    });
  };

  const handleExportScope = () => {
    const scopeEvents =
      state.view === "month"
        ? sortedEvents.filter((e) => e.dateIso.startsWith(activeMonth.ymPrefix))
        : state.view === "week"
          ? sortedEvents.filter(
              (e) =>
                e.dateIso >= activeWeek.startIso && e.dateIso <= activeWeek.endIso,
            )
          : sortedEvents;
    if (scopeEvents.length === 0) return;
    downloadIcsFile(
      `examahead-calendar-${state.view}-${state.month}.ics`,
      generateIcsContent(scopeEvents),
    );
  };

  const visibleInScopeCount = React.useMemo(() => {
    if (state.view === "month") {
      return sortedEvents.filter((e) => e.dateIso.startsWith(activeMonth.ymPrefix))
        .length;
    }
    if (state.view === "week") {
      return sortedEvents.filter(
        (e) => e.dateIso >= activeWeek.startIso && e.dateIso <= activeWeek.endIso,
      ).length;
    }
    return sortedEvents.length;
  }, [state.view, sortedEvents, activeMonth.ymPrefix, activeWeek]);

  const agendaGroups = React.useMemo(() => {
    const groups = new Map<string, ExamCalendarEvent[]>();
    for (const ev of sortedEvents) {
      const arr = groups.get(ev.dateIso) ?? [];
      arr.push(ev);
      groups.set(ev.dateIso, arr);
    }
    return Array.from(groups.entries());
  }, [sortedEvents]);

  return (
    <PageContainer lang={locale} className="flex flex-col gap-4">
      <PageHeader
        className="border-b-0 pb-0"
        title={locale === "gu" ? "પરીક્ષા કેલેન્ડર" : "Exam calendar"}
        description={
          locale === "gu"
            ? "નિશ્ચિત, સંભવિત, મુલતવી અને રદ થયેલ તારીખો (IST)."
            : "Confirmed, tentative, postponed, and cancelled milestones in Asia/Kolkata (IST)."
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10 gap-1.5 active:opacity-90 disabled:pointer-events-none disabled:opacity-50 sm:min-h-9"
            onClick={handleExportScope}
            disabled={visibleInScopeCount === 0}
          >
            <Download className="size-4" aria-hidden="true" />
            <span>
              Export .ics ({visibleInScopeCount > 0 ? visibleInScopeCount : sortedEvents.length})
            </span>
          </Button>
        }
      />

      {/* Compact Countdown & Clash Strip */}
      <div className="grid gap-3 md:grid-cols-12">
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-primary px-4 py-3 text-primary-foreground md:col-span-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-primary-foreground/80">
              {locale === "gu" ? "આગામી મુખ્ય પરીક્ષા" : "Next upcoming exam"}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold">
              {nextExam
                ? locale === "gu"
                  ? nextExam.titleGu
                  : nextExam.title
                : "No upcoming exam in current filter"}
            </p>
          </div>
          {nextExam && nextExamDays !== null ? (
            <div className="shrink-0 text-right">
              <span className="font-mono text-xl font-bold tabular-nums">
                {nextExamDays === 0 ? "Today" : `${nextExamDays}d`}
              </span>
              <p className="font-mono text-xs text-primary-foreground/80 tabular-nums">
                {nextExam.dateIso}
              </p>
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            "items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 md:col-span-6",
            confirmedClashIds.size > 0 || sameDayConflictIds.size > 0
              ? "flex"
              : "hidden md:flex",
          )}
        >
          <div className="flex items-center gap-2.5">
            {confirmedClashIds.size > 0 || sameDayConflictIds.size > 0 ? (
              <AlertTriangle
                className="size-4 shrink-0 text-warning-foreground"
                aria-hidden="true"
              />
            ) : (
              <Clock
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            )}
            <div className="text-xs">
              <p className="font-semibold text-foreground">
                {confirmedClashIds.size > 0
                  ? `${confirmedClashIds.size} events have confirmed time overlaps`
                  : sameDayConflictIds.size > 0
                    ? `${sameDayConflictIds.size} exams share a date without published times`
                    : "No schedule clashes in active filter"}
              </p>
              <p className="text-muted-foreground">
                Reference date: {formatIstShortDate(todayIstIso, locale)} (IST)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Controls Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 sm:min-h-9"
              onClick={handleToday}
            >
              Today
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="min-h-10 min-w-10 sm:min-h-9 sm:min-w-9 sm:size-9"
              aria-label={state.view === "week" ? "Previous week" : "Previous month"}
              onClick={() => handleNavigate(-1)}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
            <h2 className="min-w-[140px] text-center text-sm font-semibold text-foreground">
              {state.view === "week" ? activeWeek.label : activeMonth.label}
            </h2>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="min-h-10 min-w-10 sm:min-h-9 sm:min-w-9 sm:size-9"
              aria-label={state.view === "week" ? "Next week" : "Next month"}
              onClick={() => handleNavigate(1)}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 md:hidden"
              aria-expanded={mobileFiltersOpen}
              onClick={() => setMobileFiltersOpen((v) => !v)}
            >
              <span>
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </span>
            </Button>

            <div
              className="flex items-center rounded-md border border-border bg-secondary p-0.5"
              role="group"
              aria-label="Calendar view"
            >
              {(["month", "week", "agenda"] as CalendarViewMode[]).map((mode) => {
                const mobileActive = (!hasExplicitView ? "agenda" : state.view) === mode;
                const desktopActive = state.view === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={desktopActive}
                    onClick={() => updateState({ view: mode })}
                    className={cn(
                      "min-h-9 cursor-pointer rounded-sm px-3 text-xs font-medium capitalize transition-colors active:opacity-90 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8",
                      mobileActive
                        ? "bg-primary text-primary-foreground md:bg-transparent md:text-muted-foreground"
                        : "text-muted-foreground hover:text-foreground",
                      desktopActive
                        ? "md:bg-primary md:text-primary-foreground"
                        : "md:bg-transparent md:text-muted-foreground md:hover:text-foreground",
                    )}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div
          className={cn(
            "flex-wrap items-center gap-2 border-t border-border-subtle pt-3",
            mobileFiltersOpen ? "flex" : "hidden md:flex",
          )}
        >
          <div className="w-40">
            <Select
              value={state.authority}
              onValueChange={(v) => updateState({ authority: v ?? "all" })}
            >
              <SelectTrigger aria-label="Filter by authority" className="min-h-10 sm:min-h-9">
                <SelectValue>
                  {state.authority === "all" ? "All boards" : state.authority}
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

          <div className="w-44">
            <Select
              value={state.type}
              onValueChange={(v) =>
                updateState({ type: (v ?? "all") as CalendarEventType | "all" })
              }
            >
              <SelectTrigger aria-label="Filter by event type" className="min-h-10 sm:min-h-9">
                <SelectValue>
                  {state.type === "all"
                    ? "All event types"
                    : TYPE_LABELS[state.type].label}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All event types</SelectItem>
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isAuthenticated ? (
            <label className="inline-flex cursor-pointer items-center gap-2 px-2 text-xs font-medium text-foreground">
              <Checkbox
                checked={state.trackedOnly}
                onCheckedChange={(checked) =>
                  updateState({ trackedOnly: Boolean(checked) })
                }
              />
              <span>My tracked exams ({trackedExamIds.length})</span>
            </label>
          ) : (
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(currentUrl)}`}
              className="px-2 text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              Sign in to filter tracked exams
            </Link>
          )}
        </div>
      </div>

      {/* Main Calendar Views */}
      {requiresAuthForFilter === "tracked" ? (
        <EmptyState
          title="Sign in to view your tracked exams"
          description="Tracked exam milestones are tied to your personal account."
          actionLabel="Sign in with Google"
          onAction={() =>
            router.push(`/login?callbackUrl=${encodeURIComponent(currentUrl)}`)
          }
        />
      ) : sortedEvents.length === 0 ? (
        <EmptyState
          title="No calendar events match these filters"
          description="Try resetting the board or event-type filter to view all scheduled milestones."
          actionLabel="Reset filters"
          onAction={() => router.push(pathname, { scroll: false })}
        />
      ) : (
        <>
          {/* Mobile default: readable Agenda unless user explicitly picked month/week */}
          {!hasExplicitView ? (
            <div className="md:hidden">
              <AgendaList
                groups={agendaGroups}
                locale={locale}
                confirmedClashIds={confirmedClashIds}
                sameDayConflictIds={sameDayConflictIds}
                onSelect={setSelectedEvent}
              />
            </div>
          ) : null}

          {state.view === "month" ? (
            <div
              className={cn(
                "overflow-x-auto rounded-lg border border-border bg-card",
                !hasExplicitView && "hidden md:block",
              )}
            >
              <div className="min-w-[680px]">
                <div className="grid grid-cols-7 border-b border-border bg-secondary/40 text-center text-xs font-semibold text-muted-foreground">
                  {WEEKDAYS.map((d) => (
                    <div key={d} className="py-2">
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 divide-x divide-y divide-border-subtle">
                  {Array.from({ length: activeMonth.startOffset }).map((_, i) => (
                    <div key={`pad-${i}`} className="min-h-24 bg-background/40 p-1.5" />
                  ))}
                  {Array.from({ length: activeMonth.days }).map((_, idx) => {
                    const day = idx + 1;
                    const iso = `${activeMonth.ymPrefix}-${String(day).padStart(2, "0")}`;
                    const dayEvents = eventsByDate.get(iso) ?? [];
                    const isToday = iso === todayIstIso;
                    return (
                      <div
                        key={iso}
                        className={cn(
                          "flex min-h-24 flex-col gap-1 p-1.5",
                          isToday && "bg-accent/40",
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex size-6 items-center justify-center rounded-sm font-mono text-xs font-semibold tabular-nums",
                            isToday
                              ? "bg-primary text-primary-foreground"
                              : "text-foreground",
                          )}
                        >
                          {day}
                        </span>
                        <div className="flex flex-col gap-1">
                          {dayEvents.slice(0, 3).map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => setSelectedEvent(ev)}
                              className={cn(
                                "w-full cursor-pointer rounded-sm border px-1.5 py-1 text-left text-xs leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                confirmedClashIds.has(ev.id)
                                  ? "border-warning-foreground/40 bg-warning text-warning-foreground"
                                  : ev.status === "cancelled"
                                    ? "border-danger-foreground/30 bg-danger text-danger-foreground line-through"
                                    : "border-border bg-background text-foreground hover:border-primary/40",
                              )}
                            >
                              <span className="block truncate font-medium">
                                {locale === "gu" ? ev.titleGu : ev.title}
                              </span>
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {ev.authorityShort}
                              </span>
                            </button>
                          ))}
                          {dayEvents.length > 3 ? (
                            <button
                              type="button"
                              onClick={() => updateState({ view: "agenda", date: iso })}
                              className="cursor-pointer px-1 text-left text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                            >
                              +{dayEvents.length - 3} more
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          {state.view === "week" ? (
            <div
              className={cn(
                "grid gap-3 md:grid-cols-7",
                !hasExplicitView && "hidden md:grid",
              )}
            >
              {activeWeek.dates.map((iso) => {
                const dayEvents = eventsByDate.get(iso) ?? [];
                const isToday = iso === todayIstIso;
                return (
                  <div
                    key={iso}
                    className={cn(
                      "flex min-h-36 flex-col gap-2 rounded-lg border border-border bg-card p-3",
                      isToday && "border-primary/50 bg-accent/25",
                    )}
                  >
                    <p className="font-mono text-xs font-semibold text-foreground tabular-nums">
                      {formatIstShortDate(iso, locale)}
                    </p>
                    {dayEvents.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No events</p>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {dayEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className="cursor-pointer rounded-md border border-border-subtle bg-background p-2 text-left transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <p className="text-xs font-semibold text-foreground">
                              {locale === "gu" ? ev.titleGu : ev.title}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {ev.authorityShort} · {TYPE_LABELS[ev.type].label}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          {state.view === "agenda" ? (
            <AgendaList
              groups={agendaGroups}
              locale={locale}
              confirmedClashIds={confirmedClashIds}
              sameDayConflictIds={sameDayConflictIds}
              onSelect={setSelectedEvent}
            />
          ) : null}
        </>
      )}

      <EventDetailDrawer
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        locale={locale}
        isAuthenticated={isAuthenticated}
        isTracked={
          selectedEvent
            ? trackedExamIds.includes(selectedEvent.recruitmentId)
            : false
        }
        onToggleTrack={toggleTrackedExam}
        hasConfirmedClash={
          selectedEvent ? confirmedClashIds.has(selectedEvent.id) : false
        }
        hasSameDayConflict={
          selectedEvent ? sameDayConflictIds.has(selectedEvent.id) : false
        }
      />
    </PageContainer>
  );
}

function AgendaList({
  groups,
  locale,
  confirmedClashIds,
  sameDayConflictIds,
  onSelect,
}: {
  groups: [string, ExamCalendarEvent[]][];
  locale: "en" | "gu";
  confirmedClashIds: Set<string>;
  sameDayConflictIds: Set<string>;
  onSelect: (ev: ExamCalendarEvent) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {groups.map(([dateIso, events]) => (
        <section
          key={dateIso}
          className="rounded-lg border border-border bg-card"
        >
          <div className="border-b border-border-subtle bg-secondary/40 px-4 py-2 font-mono text-xs font-semibold text-foreground tabular-nums">
            {formatIstShortDate(dateIso, locale)}
          </div>
          <div className="flex flex-col divide-y divide-border-subtle">
            {events.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onSelect(ev)}
                className="flex w-full cursor-pointer flex-col justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral">{ev.authorityShort}</Badge>
                    <Badge variant={STATUS_BADGE[ev.status].variant}>
                      {locale === "gu"
                        ? STATUS_BADGE[ev.status].labelGu
                        : STATUS_BADGE[ev.status].label}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {locale === "gu"
                        ? TYPE_LABELS[ev.type].labelGu
                        : TYPE_LABELS[ev.type].label}
                    </span>
                    {confirmedClashIds.has(ev.id) ? (
                      <Badge variant="warning">Confirmed overlap</Badge>
                    ) : sameDayConflictIds.has(ev.id) ? (
                      <Badge variant="neutral">Same-day exam</Badge>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {locale === "gu" ? ev.titleGu : ev.title}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                  {ev.startTimeIst ? `${ev.startTimeIst} IST` : "Time unannounced"}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
