"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  List,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import type {
  CalendarEventStatus,
  CalendarEventType,
  ExamCalendarEvent,
} from "@/features/calendar/types";

const EVENT_TYPE_LABELS: Record<
  CalendarEventType,
  { label: string; short: string }
> = {
  application_start: { label: "Application opening", short: "Opens" },
  application_close: { label: "Application deadline", short: "Deadline" },
  fee_deadline: { label: "Fee deadline", short: "Fee" },
  exam: { label: "Exam date", short: "Exam" },
  admit_card: { label: "Call letter / Interview", short: "Admit card" },
  doc_verification: { label: "Document verification", short: "DV" },
  result: { label: "Result date", short: "Result" },
};

const STATUS_META: Record<
  CalendarEventStatus,
  { label: string; variant: "success-light" | "warning-light" | "destructive-light" | "outline" }
> = {
  confirmed: { label: "Confirmed", variant: "success-light" },
  tentative: { label: "Tentative", variant: "warning-light" },
  postponed: { label: "Postponed", variant: "warning-light" },
  cancelled: { label: "Cancelled", variant: "destructive-light" },
};

const AUTHORITIES = [
  { value: "all", label: "All Boards" },
  { value: "GSSSB", label: "GSSSB" },
  { value: "GPSSB", label: "GPSSB" },
  { value: "GHC", label: "Gujarat High Court" },
  { value: "GPRB", label: "GPRB" },
  { value: "GPSC", label: "GPSC" },
] as const;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function shiftMonth(monthStr: string, delta: number): string {
  const [y, m] = monthStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  return `${yy}-${mm}`;
}

function formatMonthHeading(monthStr: string): string {
  const [y, m] = monthStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

function formatDateHeading(dateIso: string): string {
  const dt = new Date(`${dateIso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return dateIso;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

function getMonthGridDays(monthStr: string): Array<string | null> {
  const [y, m] = monthStr.split("-").map(Number);
  const firstDay = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const startDow = firstDay.getUTCDay();

  const cells: Array<string | null> = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${monthStr}-${String(d).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

interface ExamCalendarClientProps {
  initialEvents: ExamCalendarEvent[];
  todayIstIso: string;
  initialMonth: string;
  initialDate: string;
  initialAuthority: string;
  initialEventType: string;
  initialView: "month" | "list" | "auto";
}

export function ExamCalendarClient({
  initialEvents,
  todayIstIso,
  initialMonth,
  initialDate,
  initialAuthority,
  initialEventType,
  initialView,
}: ExamCalendarClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [month, setMonth] = React.useState(initialMonth);
  const [selectedDate, setSelectedDate] = React.useState(initialDate);
  const [authority, setAuthority] = React.useState(initialAuthority);
  const [eventType, setEventType] = React.useState(initialEventType);
  const [desktopView, setDesktopView] = React.useState<"month" | "list">(
    initialView === "list" ? "list" : "month"
  );

  const syncUrl = React.useCallback(
    (next: {
      month?: string;
      date?: string;
      authority?: string;
      type?: string;
      view?: "month" | "list";
    }) => {
      const params = new URLSearchParams(searchParams.toString());
      const m = next.month ?? month;
      const d = next.date ?? selectedDate;
      const a = next.authority ?? authority;
      const t = next.type ?? eventType;
      const v = next.view ?? desktopView;

      if (m !== todayIstIso.slice(0, 7)) params.set("month", m);
      else params.delete("month");

      if (d !== todayIstIso) params.set("date", d);
      else params.delete("date");

      if (a !== "all") params.set("authority", a);
      else params.delete("authority");

      if (t !== "all") params.set("type", t);
      else params.delete("type");

      if (v === "list") params.set("view", "list");
      else params.delete("view");

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [authority, desktopView, eventType, month, pathname, router, searchParams, selectedDate, todayIstIso]
  );

  const filteredEvents = React.useMemo(() => {
    return initialEvents
      .filter((ev) => (authority === "all" ? true : ev.authorityShort === authority))
      .filter((ev) => (eventType === "all" ? true : ev.type === eventType))
      .filter((ev) => ev.dateIso.startsWith(month))
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  }, [authority, eventType, initialEvents, month]);

  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, ExamCalendarEvent[]>();
    for (const ev of filteredEvents) {
      const list = map.get(ev.dateIso) ?? [];
      list.push(ev);
      map.set(ev.dateIso, list);
    }
    return map;
  }, [filteredEvents]);

  const selectedDateEvents = eventsByDate.get(selectedDate) ?? [];
  const agendaGroups = React.useMemo(
    () => Array.from(eventsByDate.entries()).sort(([a], [b]) => a.localeCompare(b)),
    [eventsByDate]
  );

  const gridDays = React.useMemo(() => getMonthGridDays(month), [month]);

  const handleMonthChange = (nextMonth: string) => {
    setMonth(nextMonth);
    const nextDate = nextMonth === todayIstIso.slice(0, 7) ? todayIstIso : `${nextMonth}-01`;
    setSelectedDate(nextDate);
    syncUrl({ month: nextMonth, date: nextDate });
  };

  const renderEventRow = (ev: ExamCalendarEvent) => {
    const typeMeta = EVENT_TYPE_LABELS[ev.type] ?? { label: ev.type, short: ev.type };
    const statusMeta = STATUS_META[ev.status] ?? STATUS_META.confirmed;

    return (
      <li key={ev.id} className="flex flex-col gap-2 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="primary-light">{typeMeta.label}</Badge>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
          <span className="type-caption font-medium text-muted-foreground tabular-nums">
            {ev.authorityShort}
            {ev.adNumber && ev.adNumber !== "N/A" ? ` · ${ev.adNumber}` : ""}
          </span>
        </div>

        <p className="type-body break-words font-semibold text-foreground">
          {ev.title}
        </p>

        {ev.titleGu && ev.titleGu !== ev.title ? (
          <p className="type-caption break-words text-muted-foreground">
            {ev.titleGu}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-0.5">
          {ev.startTimeIst ? (
            <span className="type-caption text-muted-foreground tabular-nums">
              {ev.startTimeIst}
              {ev.endTimeIst ? ` – ${ev.endTimeIst}` : ""} IST
            </span>
          ) : null}

          {ev.recruitmentSlug ? (
            <Link
              href={`/jobs/${ev.recruitmentSlug}`}
              className="inline-flex min-h-11 items-center type-caption font-medium text-primary hover:underline"
            >
              View recruitment
            </Link>
          ) : null}

          {ev.officialUrl ? (
            <a
              href={ev.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 type-caption font-medium text-foreground hover:text-primary hover:underline"
            >
              <span>Official source</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Exam Calendar / પરીક્ષા કેલેન્ડર
        </h1>
        <p className="type-meta text-muted-foreground">
          All dates in Asia/Kolkata (IST) · Official deadlines, exam dates, and schedules
        </p>
      </div>

      {/* Top Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => handleMonthChange(shiftMonth(month, -1))}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-input bg-card px-2.5 text-foreground transition-colors hover:bg-hover"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>

          <span className="min-w-36 text-center type-job-title font-semibold text-foreground tabular-nums">
            {formatMonthHeading(month)}
          </span>

          <button
            type="button"
            aria-label="Next month"
            onClick={() => handleMonthChange(shiftMonth(month, 1))}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-input bg-card px-2.5 text-foreground transition-colors hover:bg-hover"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              const currentMonth = todayIstIso.slice(0, 7);
              setMonth(currentMonth);
              setSelectedDate(todayIstIso);
              syncUrl({ month: currentMonth, date: todayIstIso });
            }}
            className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover"
          >
            Today
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by event type"
            value={eventType}
            onChange={(e) => {
              const val = e.target.value;
              setEventType(val);
              syncUrl({ type: val });
            }}
            className="min-h-11 rounded-md border border-input bg-card px-3 type-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <option value="all">All Event Types</option>
            {Object.entries(EVENT_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by board"
            value={authority}
            onChange={(e) => {
              const val = e.target.value;
              setAuthority(val);
              syncUrl({ authority: val });
            }}
            className="min-h-11 rounded-md border border-input bg-card px-3 type-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {AUTHORITIES.map((auth) => (
              <option key={auth.value} value={auth.value}>
                {auth.label}
              </option>
            ))}
          </select>

          {/* Desktop Month / List toggle */}
          <div className="hidden items-center gap-1 rounded-md border border-border bg-card p-1 md:inline-flex">
            <button
              type="button"
              aria-pressed={desktopView === "month"}
              onClick={() => {
                setDesktopView("month");
                syncUrl({ view: "month" });
              }}
              className={
                desktopView === "month"
                  ? "inline-flex min-h-9 items-center gap-1.5 rounded bg-selected px-3 type-caption font-semibold text-selected-foreground"
                  : "inline-flex min-h-9 items-center gap-1.5 rounded px-3 type-caption font-medium text-muted-foreground hover:text-foreground"
              }
            >
              <CalendarDays className="size-3.5" aria-hidden="true" />
              <span>Month</span>
            </button>
            <button
              type="button"
              aria-pressed={desktopView === "list"}
              onClick={() => {
                setDesktopView("list");
                syncUrl({ view: "list" });
              }}
              className={
                desktopView === "list"
                  ? "inline-flex min-h-9 items-center gap-1.5 rounded bg-selected px-3 type-caption font-semibold text-selected-foreground"
                  : "inline-flex min-h-9 items-center gap-1.5 rounded px-3 type-caption font-medium text-muted-foreground hover:text-foreground"
              }
            >
              <List className="size-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Month Grid + Selected Date Panel */}
      {desktopView === "month" ? (
        <div className="hidden gap-6 md:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
          <Frame>
            <FramePanel className="p-3">
              <div className="grid grid-cols-7 gap-1 border-b border-border pb-2 text-center type-caption font-semibold text-muted-foreground">
                {WEEKDAYS.map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 pt-2">
                {gridDays.map((dayIso, idx) => {
                  if (!dayIso) {
                    return <div key={`empty-${idx}`} className="min-h-16 rounded-md" />;
                  }
                  const dayNum = Number(dayIso.slice(8, 10));
                  const dayEvents = eventsByDate.get(dayIso) ?? [];
                  const isToday = dayIso === todayIstIso;
                  const isSelected = dayIso === selectedDate;

                  return (
                    <button
                      key={dayIso}
                      type="button"
                      onClick={() => {
                        setSelectedDate(dayIso);
                        syncUrl({ date: dayIso });
                      }}
                      aria-label={`${formatDateHeading(dayIso)}, ${dayEvents.length} events`}
                      aria-pressed={isSelected}
                      className={
                        isSelected
                          ? "flex min-h-16 flex-col items-start justify-between rounded-md border border-primary bg-selected p-1.5 text-left text-selected-foreground transition-colors"
                          : isToday
                            ? "flex min-h-16 flex-col items-start justify-between rounded-md border border-primary/50 bg-card p-1.5 text-left text-foreground transition-colors hover:bg-hover"
                            : "flex min-h-16 flex-col items-start justify-between rounded-md border border-transparent bg-card p-1.5 text-left text-foreground transition-colors hover:bg-hover"
                      }
                    >
                      <span className="type-caption font-semibold tabular-nums">
                        {dayNum}
                      </span>
                      {dayEvents.length > 0 ? (
                        <span className="inline-flex items-center rounded bg-primary/10 px-1.5 py-0.5 type-caption font-medium text-primary tabular-nums">
                          {dayEvents.length} {dayEvents.length === 1 ? "event" : "events"}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </FramePanel>
          </Frame>

          <Frame>
            <FrameHeader>
              <FrameTitle>{formatDateHeading(selectedDate)}</FrameTitle>
              <FrameDescription>
                {selectedDateEvents.length}{" "}
                {selectedDateEvents.length === 1 ? "scheduled event" : "scheduled events"}
              </FrameDescription>
            </FrameHeader>
            <FramePanel className="p-0">
              {selectedDateEvents.length === 0 ? (
                <div className="p-4 type-body text-muted-foreground">
                  No scheduled events on this date. Select a highlighted date or switch to List view to see all events in {formatMonthHeading(month)}.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {selectedDateEvents.map(renderEventRow)}
                </ul>
              )}
            </FramePanel>
          </Frame>
        </div>
      ) : null}

      {/* Agenda / List View (Default on Mobile, Optional Toggle on Desktop) */}
      <div className={desktopView === "list" ? "block" : "block md:hidden"}>
        {agendaGroups.length === 0 ? (
          <Frame>
            <FrameHeader>
              <FrameTitle>No events in {formatMonthHeading(month)}</FrameTitle>
              <FrameDescription>
                Try navigating to another month or resetting board and event type filters.
              </FrameDescription>
            </FrameHeader>
            <FramePanel>
              <button
                type="button"
                onClick={() => {
                  setAuthority("all");
                  setEventType("all");
                  syncUrl({ authority: "all", type: "all" });
                }}
                className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-hover"
              >
                Reset filters
              </button>
            </FramePanel>
          </Frame>
        ) : (
          <div className="flex flex-col gap-5">
            {agendaGroups.map(([dateIso, events]) => (
              <section key={dateIso} className="flex flex-col gap-2">
                <h2 className="type-meta font-semibold text-muted-foreground tabular-nums">
                  {formatDateHeading(dateIso)}
                </h2>
                <Frame>
                  <FramePanel className="p-0">
                    <ul className="divide-y divide-border">
                      {events.map(renderEventRow)}
                    </ul>
                  </FramePanel>
                </Frame>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
