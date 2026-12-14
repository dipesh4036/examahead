"use client";

import * as React from "react";
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import {
  EventDetailDrawer,
  STATUS_BADGE,
  TYPE_LABELS,
} from "@/features/calendar/components/event-detail-drawer";
import type {
  CalendarEventType,
  ExamCalendarEvent,
} from "@/features/calendar/types";
import {
  downloadIcsFile,
  generateIcsContent,
} from "@/features/calendar/utils/ics";

type CalendarViewMode = "month" | "week" | "agenda";

function getTodayIstIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatIstReferenceLabel(iso: string): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt);
}

const TODAY_ISO = getTodayIstIso();

const MONTHS = [
  { year: 2026, monthIndex: 11, label: "December 2026", days: 31, startOffset: 2 },
  { year: 2027, monthIndex: 0, label: "January 2027", days: 31, startOffset: 5 },
] as const;

const WEEKS = [
  { label: "07 Dec – 13 Dec 2026", startIso: "2026-12-07", dates: ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"] },
  { label: "14 Dec – 20 Dec 2026", startIso: "2026-12-14", dates: ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"] },
  { label: "21 Dec – 27 Dec 2026", startIso: "2026-12-21", dates: ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"] },
  { label: "28 Dec – 03 Jan 2027", startIso: "2026-12-28", dates: ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"] },
  { label: "04 Jan – 10 Jan 2027", startIso: "2027-01-04", dates: ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10"] },
  { label: "11 Jan – 17 Jan 2027", startIso: "2027-01-11", dates: ["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14", "2027-01-15", "2027-01-16", "2027-01-17"] },
] as const;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toMinutes(time: string | null): number | null {
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function detectExamClashes(events: ExamCalendarEvent[]): Set<string> {
  const clashingIds = new Set<string>();
  const activeExams = events.filter(
    (e) => e.type === "exam" && e.status !== "cancelled" && e.status !== "postponed"
  );

  for (let i = 0; i < activeExams.length; i++) {
    for (let j = i + 1; j < activeExams.length; j++) {
      const a = activeExams[i];
      const b = activeExams[j];
      if (a.dateIso !== b.dateIso) continue;
      const aStart = toMinutes(a.startTimeIst) ?? 0;
      const aEnd = toMinutes(a.endTimeIst) ?? aStart + 120;
      const bStart = toMinutes(b.startTimeIst) ?? 0;
      const bEnd = toMinutes(b.endTimeIst) ?? bStart + 120;
      if (aStart < bEnd && bStart < aEnd) {
        clashingIds.add(a.id);
        clashingIds.add(b.id);
      }
    }
  }
  return clashingIds;
}

function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00Z`).getTime();
  const to = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

export function ExamCalendarView({
  initialEvents = [],
}: {
  initialEvents?: ExamCalendarEvent[];
}) {
  const { locale, trackedExamIds, toggleTrackedExam } = useDashboard();
  const [view, setView] = React.useState<CalendarViewMode>("month");
  const [monthIdx, setMonthIdx] = React.useState(0);
  const [weekIdx, setWeekIdx] = React.useState(0);
  const [authority, setAuthority] = React.useState("all");
  const [eventType, setEventType] = React.useState<CalendarEventType | "all">("all");
  const [trackedOnly, setTrackedOnly] = React.useState(false);
  const [selectedEvent, setSelectedEvent] = React.useState<ExamCalendarEvent | null>(null);

  const filteredEvents = React.useMemo(() => {
    return initialEvents.filter((ev) => {
      if (authority !== "all" && ev.authorityShort !== authority) return false;
      if (eventType !== "all" && ev.type !== eventType) return false;
      if (trackedOnly && !trackedExamIds.includes(ev.recruitmentId)) return false;
      return true;
    }).sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  }, [initialEvents, authority, eventType, trackedOnly, trackedExamIds]);

  const clashingIds = React.useMemo(
    () => detectExamClashes(filteredEvents),
    [filteredEvents]
  );

  const nextExam = React.useMemo(() => {
    return filteredEvents.find(
      (ev) =>
        ev.type === "exam" &&
        ev.status !== "cancelled" &&
        ev.status !== "postponed" &&
        ev.dateIso >= TODAY_ISO
    );
  }, [filteredEvents]);

  const currentMonth = MONTHS[monthIdx];
  const currentWeek = WEEKS[weekIdx];

  const handleToday = () => {
    setMonthIdx(0);
    setWeekIdx(0);
  };

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "પરીક્ષા કેલેન્ડર" : "Exam Calendar"}
        description={
          locale === "gu"
            ? "પરીક્ષાની તારીખો, અરજી અંતિમ તારીખો, કોલ લેટર અને પરિણામો (Asia/Kolkata IST)."
            : "Track confirmed, tentative, postponed, and cancelled exam milestones across Gujarat boards (Asia/Kolkata IST)."
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              downloadIcsFile(
                "examahead-gujarat-exams.ics",
                generateIcsContent(filteredEvents)
              )
            }
          >
            <Download className="size-4" aria-hidden="true" />
            <span>Export .ics ({filteredEvents.length})</span>
          </Button>
        }
      />

      {/* Top Strip: Next Exam Countdown + Clash Warning */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[#263C30] bg-[#263C30] px-4 py-4 text-[#F5F3E8] sm:px-5 lg:col-span-6">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-mono text-[11px] text-[#E8D5A7] uppercase">
              Next Upcoming Exam
            </span>
            <p className="truncate text-sm font-semibold">
              {nextExam
                ? locale === "gu"
                  ? nextExam.titleGu
                  : nextExam.title
                : "No upcoming exam in current filter"}
            </p>
            {nextExam ? (
              <span className="font-mono text-xs text-[#D4D9CC] tabular-nums">
                {nextExam.dateIso}
                {nextExam.startTimeIst ? ` · ${nextExam.startTimeIst} IST` : ""}
              </span>
            ) : null}
          </div>
          {nextExam ? (
            <div className="shrink-0 rounded-md border border-[#B59B62]/50 bg-[#B59B62]/15 px-3 py-2 text-center">
              <span className="block font-mono text-lg leading-none font-semibold text-[#E8D5A7] tabular-nums">
                {daysBetween(TODAY_ISO, nextExam.dateIso)}d
              </span>
              <span className="text-[10px] text-[#D4D9CC]">remaining</span>
            </div>
          ) : null}
        </div>

        <div className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-card px-4 py-4 sm:px-5 lg:col-span-6">
          {clashingIds.size > 0 ? (
            <>
              <AlertTriangle
                className="size-5 shrink-0 text-warning-foreground"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-0.5 text-xs">
                <span className="font-semibold text-foreground">
                  Exam clash detected on 22 Dec 2026
                </span>
                <span className="text-muted-foreground">
                  {clashingIds.size} exam slots overlap in the 11:00–13:30 IST window. Select an event to inspect.
                </span>
              </div>
            </>
          ) : (
            <>
              <Clock className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <div className="flex flex-col gap-0.5 text-xs">
                <span className="font-semibold text-foreground">
                  No schedule clashes in active filter
                </span>
                <span className="text-muted-foreground">
                  Reference date: {formatIstReferenceLabel(TODAY_ISO)} (IST).
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Toolbar: View Switcher, Date Nav, Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleToday}>
              Today
            </Button>
            {view === "month" ? (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={monthIdx === 0}
                  onClick={() => setMonthIdx(0)}
                  aria-label="Previous month"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Button>
                <span className="min-w-32 text-center text-sm font-semibold text-foreground">
                  {currentMonth.label}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={monthIdx === MONTHS.length - 1}
                  onClick={() => setMonthIdx(1)}
                  aria-label="Next month"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ) : view === "week" ? (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={weekIdx === 0}
                  onClick={() => setWeekIdx((w) => Math.max(0, w - 1))}
                  aria-label="Previous week"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Button>
                <span className="min-w-44 text-center font-mono text-xs font-semibold text-foreground tabular-nums">
                  {currentWeek.label}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={weekIdx === WEEKS.length - 1}
                  onClick={() => setWeekIdx((w) => Math.min(WEEKS.length - 1, w + 1))}
                  aria-label="Next week"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ) : (
              <span className="text-sm font-semibold text-foreground">
                Dec 2026 – Jan 2027 Timeline
              </span>
            )}
          </div>

          <div className="inline-flex rounded-md border border-border bg-secondary p-0.5">
            {(["month", "week", "agenda"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                aria-pressed={view === mode}
                className={cn(
                  "rounded-sm px-3 py-1.5 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  view === mode
                    ? "bg-card font-semibold text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle pt-3">
          <div className="w-40">
            <Select
              value={authority}
              onValueChange={(val) => setAuthority(val ?? "all")}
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

          <div className="w-44">
            <Select
              value={eventType}
              onValueChange={(val) =>
                setEventType((val ?? "all") as CalendarEventType | "all")
              }
            >
              <SelectTrigger aria-label="Filter by event type">
                <SelectValue>
                  {eventType === "all"
                    ? "All event types"
                    : TYPE_LABELS[eventType].label}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All event types</SelectItem>
                {(Object.keys(TYPE_LABELS) as CalendarEventType[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {TYPE_LABELS[key].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Checkbox
            label={`My tracked exams (${trackedExamIds.length})`}
            checked={trackedOnly}
            onCheckedChange={(checked) => setTrackedOnly(Boolean(checked))}
          />
        </div>
      </div>

      {/* Mobile: always render readable agenda even if Month was selected on desktop */}
      <div className={cn(view === "agenda" ? "block" : "hidden md:block")}>
        {view === "month" ? (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="grid grid-cols-7 border-b border-border bg-secondary/60 text-center">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-2 font-mono text-xs font-semibold text-muted-foreground"
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-border-subtle">
              {Array.from({ length: currentMonth.startOffset }).map((_, i) => (
                <div key={`pad-${i}`} className="min-h-28 bg-background/40 p-2" />
              ))}
              {Array.from({ length: currentMonth.days }).map((_, idx) => {
                const day = idx + 1;
                const m = String(currentMonth.monthIndex + 1).padStart(2, "0");
                const d = String(day).padStart(2, "0");
                const iso = `${currentMonth.year}-${m}-${d}`;
                const dayEvents = filteredEvents.filter((e) => e.dateIso === iso);
                const isToday = iso === TODAY_ISO;

                return (
                  <div
                    key={iso}
                    className={cn(
                      "flex min-h-28 flex-col gap-1 p-2",
                      isToday && "bg-accent/40"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex size-6 items-center justify-center rounded-sm font-mono text-xs tabular-nums",
                        isToday
                          ? "bg-primary font-semibold text-primary-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {day}
                    </span>
                    <div className="flex flex-col gap-1">
                      {dayEvents.map((ev) => {
                        const clash = clashingIds.has(ev.id);
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className={cn(
                              "flex flex-col items-start rounded-sm border px-1.5 py-1 text-left text-[11px] leading-tight transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              clash
                                ? "border-warning-foreground/40 bg-warning text-warning-foreground"
                                : "border-border bg-background text-foreground"
                            )}
                          >
                            <span className="line-clamp-2 font-medium">
                              {locale === "gu" ? ev.titleGu : ev.title}
                            </span>
                            <span className="mt-0.5 font-mono text-[10px] opacity-80">
                              {ev.authorityShort}
                              {clash ? " · Clash" : ""}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {view === "week" ? (
          <div className="grid grid-cols-7 gap-3">
            {currentWeek.dates.map((iso) => {
              const dayEvents = filteredEvents.filter((e) => e.dateIso === iso);
              const isToday = iso === TODAY_ISO;
              return (
                <div
                  key={iso}
                  className={cn(
                    "flex min-h-60 flex-col gap-2 rounded-lg border border-border bg-card p-3",
                    isToday && "border-brass"
                  )}
                >
                  <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                    {iso.slice(5)}
                  </span>
                  {dayEvents.length === 0 ? (
                    <span className="text-[11px] text-muted-foreground">No events</span>
                  ) : (
                    dayEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className="flex flex-col gap-1 rounded-md border border-border bg-background p-2 text-left text-xs transition-colors hover:border-primary"
                      >
                        <span className="font-medium text-foreground">
                          {locale === "gu" ? ev.titleGu : ev.title}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {ev.startTimeIst ? `${ev.startTimeIst} IST` : "All day"}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Agenda List (always shown on mobile, or on desktop when Agenda view is active) */}
      <div className={cn(view === "agenda" ? "block" : "block md:hidden")}>
        {filteredEvents.length === 0 ? (
          <EmptyState
            title="No calendar events match filters"
            description="Adjust authority, event type, or tracked exams filter."
            actionLabel="Reset filters"
            onAction={() => {
              setAuthority("all");
              setEventType("all");
              setTrackedOnly(false);
            }}
          />
        ) : (
          <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
            {filteredEvents.map((ev) => {
              const clash = clashingIds.has(ev.id);
              const isTracked = trackedExamIds.includes(ev.recruitmentId);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEvent(ev)}
                  className="flex flex-col justify-between gap-3 p-4 text-left transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex w-16 shrink-0 flex-col rounded-md border border-border bg-secondary/60 px-2 py-1.5 text-center">
                      <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                        {ev.dateIso.slice(5)}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                        {ev.startTimeIst ?? "IST"}
                      </span>
                    </div>

                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="neutral">{ev.authorityShort}</Badge>
                        <Badge variant={STATUS_BADGE[ev.status].variant}>
                          {locale === "gu"
                            ? STATUS_BADGE[ev.status].labelGu
                            : STATUS_BADGE[ev.status].label}
                        </Badge>
                        {clash ? (
                          <Badge variant="warning">
                            <AlertTriangle aria-hidden="true" />
                            <span>Clash</span>
                          </Badge>
                        ) : null}
                        {isTracked ? (
                          <Bookmark
                            className="size-3.5 fill-primary text-primary"
                            aria-label="Tracked exam"
                          />
                        ) : null}
                      </div>
                      <span className="text-sm font-semibold text-foreground">
                        {locale === "gu" ? ev.titleGu : ev.title}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {locale === "gu"
                          ? TYPE_LABELS[ev.type].labelGu
                          : TYPE_LABELS[ev.type].label}{" "}
                        · {ev.adNumber}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <EventDetailDrawer
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        locale={locale}
        isTracked={
          selectedEvent ? trackedExamIds.includes(selectedEvent.recruitmentId) : false
        }
        onToggleTrack={toggleTrackedExam}
        hasClash={selectedEvent ? clashingIds.has(selectedEvent.id) : false}
      />
    </PageContainer>
  );
}
