"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { CalendarEventItem } from "@/features/dashboard/types";
import {
  getIstMonthMeta,
  getTodayIstIso,
  shiftMonth,
} from "@/lib/dates";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const CATEGORY_DOT: Record<CalendarEventItem["category"], string> = {
  exam: "bg-primary",
  application: "bg-success-foreground",
  admit_card: "bg-primary",
  fee: "bg-warning-foreground",
};

const CATEGORY_LABELS = {
  en: {
    exam: "Exam",
    application: "Application",
    admit_card: "Admit card",
    fee: "Fee",
  },
  gu: {
    exam: "પરીક્ષા",
    application: "અરજી",
    admit_card: "કોલ લેટર",
    fee: "ફી",
  },
} as const;

function toIso(year: number, monthIndex: number, day: number) {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function ExamCalendar({
  events = [],
}: {
  events?: CalendarEventItem[];
}) {
  const { locale } = useDashboard();
  const todayIso = getTodayIstIso();
  const [todayYear, todayMonth] = todayIso.split("-").map(Number);

  const [cursor, setCursor] = React.useState<{ year: number; monthIndex: number }>({
    year: todayYear,
    monthIndex: todayMonth - 1,
  });
  const [selectedIso, setSelectedIso] = React.useState(todayIso);

  const currentMonth = getIstMonthMeta(cursor.year, cursor.monthIndex, locale);

  const monthEvents = React.useMemo(
    () =>
      events
        .filter((e) => e.dateIso.startsWith(currentMonth.ymPrefix))
        .sort((a, b) => a.dateIso.localeCompare(b.dateIso)),
    [events, currentMonth.ymPrefix]
  );

  const selectedEvents = React.useMemo(
    () =>
      events
        .filter((e) => e.dateIso === selectedIso)
        .sort((a, b) => (a.timeIst ?? "").localeCompare(b.timeIst ?? "")),
    [events, selectedIso]
  );

  const handleMonthShift = (delta: number) => {
    const next = shiftMonth(cursor.year, cursor.monthIndex, delta);
    setCursor(next);
    const nextMeta = getIstMonthMeta(next.year, next.monthIndex, locale);
    const firstEvent = events
      .filter((e) => e.dateIso.startsWith(nextMeta.ymPrefix))
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso))[0];
    setSelectedIso(
      firstEvent?.dateIso ?? toIso(next.year, next.monthIndex, 1)
    );
  };

  return (
    <section
      id="exam-calendar"
      aria-labelledby="calendar-heading"
      className="flex flex-col rounded-lg border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3.5">
        <div>
          <h2
            id="calendar-heading"
            className="text-base font-semibold text-foreground"
          >
            {locale === "gu" ? "પરીક્ષા કેલેન્ડર" : "Exam Calendar"}
          </h2>
          <p className="text-xs text-muted-foreground">{currentMonth.label}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => handleMonthShift(-1)}
            aria-label="Previous month"
            className="min-h-9 min-w-9"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => handleMonthShift(1)}
            aria-label="Next month"
            className="min-h-9 min-w-9"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
          <Link
            href="/exams/calendar"
            className="inline-flex min-h-9 items-center rounded-md border border-control-border/60 bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {locale === "gu" ? "સંપૂર્ણ કેલેન્ડર" : "Full calendar"}
          </Link>
        </div>
      </div>

      {/* Month grid on sm+, compact agenda fallback on narrow mobile */}
      <div className="mt-3.5 hidden sm:block">
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-1 text-[11px] font-medium text-muted-foreground"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: currentMonth.startOffset }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-9" />
          ))}

          {Array.from({ length: currentMonth.days }).map((_, idx) => {
            const day = idx + 1;
            const iso = toIso(currentMonth.year, currentMonth.monthIndex, day);
            const dayEvents = monthEvents.filter((e) => e.dateIso === iso);
            const isSelected = iso === selectedIso;
            const isToday = iso === todayIso;

            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedIso(iso)}
                aria-label={`${day} (${iso})${dayEvents.length ? `, ${dayEvents.length} events` : ""}`}
                aria-pressed={isSelected}
                className={cn(
                  "flex h-9 flex-col items-center justify-center gap-0.5 rounded-md border text-xs font-mono tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isSelected
                    ? "border-primary bg-primary font-semibold text-primary-foreground"
                    : isToday
                      ? "border-primary bg-accent/60 font-semibold text-foreground"
                      : "border-transparent text-foreground hover:bg-hover"
                )}
              >
                <span>{day}</span>
                {dayEvents.length > 0 ? (
                  <span className="flex items-center gap-0.5">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <span
                        key={ev.id}
                        className={cn(
                          "size-1.5 rounded-full",
                          isSelected
                            ? "bg-primary-foreground"
                            : CATEGORY_DOT[ev.category]
                        )}
                      />
                    ))}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected day events (or month agenda on mobile) */}
      <div className="mt-4 flex flex-col gap-2 border-t border-border-subtle pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
            {selectedIso} (IST)
          </span>
          <span className="text-xs text-muted-foreground">
            {selectedEvents.length} {locale === "gu" ? "કાર્યક્રમ" : "events"}
          </span>
        </div>

        {selectedEvents.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "પસંદ કરેલ તારીખે કોઈ પરીક્ષા કે અંતિમ તારીખ નથી."
              : "No exam or deadline scheduled on this date."}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {selectedEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-2 rounded-md border border-border-subtle bg-background p-2.5"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-xs font-semibold text-foreground">
                    {locale === "gu" ? ev.titleGu : ev.title}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {ev.authority}
                    {ev.timeIst ? ` · ${ev.timeIst} IST` : ""}
                  </span>
                </div>
                <Badge
                  variant={
                    ev.status === "cancelled"
                      ? "danger"
                      : ev.confirmed
                        ? "success"
                        : "warning"
                  }
                >
                  {ev.status === "cancelled"
                    ? "Cancelled"
                    : ev.status === "postponed"
                      ? "Postponed"
                      : ev.confirmed
                        ? "Confirmed"
                        : "Tentative"}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border-subtle pt-3 text-[11px] text-muted-foreground">
        {(Object.keys(CATEGORY_DOT) as CalendarEventItem["category"][]).map(
          (cat) => (
            <span key={cat} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", CATEGORY_DOT[cat])} />
              <span>{CATEGORY_LABELS[locale][cat]}</span>
            </span>
          )
        )}
      </div>
    </section>
  );
}
