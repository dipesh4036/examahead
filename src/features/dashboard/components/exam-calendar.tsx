"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { MOCK_CALENDAR_EVENTS } from "@/features/dashboard/data/mock-data";
import type { CalendarEventItem } from "@/features/dashboard/types";

const MONTHS = [
  { year: 2026, monthIndex: 11, label: "December 2026", labelGu: "ડિસેમ્બર 2026", days: 31, startOffset: 2 },
  { year: 2027, monthIndex: 0, label: "January 2027", labelGu: "જાન્યુઆરી 2027", days: 31, startOffset: 5 },
] as const;

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const CATEGORY_DOT: Record<CalendarEventItem["category"], string> = {
  exam: "bg-primary",
  application: "bg-success-foreground",
  admit_card: "bg-brass",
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

export function ExamCalendar() {
  const { locale } = useDashboard();
  const [monthIdx, setMonthIdx] = React.useState(0);
  const [selectedIso, setSelectedIso] = React.useState("2026-12-11");

  const currentMonth = MONTHS[monthIdx];

  const monthEvents = MOCK_CALENDAR_EVENTS.filter((e) =>
    e.dateIso.startsWith(
      `${currentMonth.year}-${String(currentMonth.monthIndex + 1).padStart(2, "0")}`
    )
  );

  const selectedEvents = MOCK_CALENDAR_EVENTS.filter(
    (e) => e.dateIso === selectedIso
  );

  const handleMonthChange = (nextIdx: number) => {
    setMonthIdx(nextIdx);
    const targetMonth = MONTHS[nextIdx];
    const firstEvent = MOCK_CALENDAR_EVENTS.find((e) =>
      e.dateIso.startsWith(
        `${targetMonth.year}-${String(targetMonth.monthIndex + 1).padStart(2, "0")}`
      )
    );
    setSelectedIso(
      firstEvent?.dateIso ?? toIso(targetMonth.year, targetMonth.monthIndex, 1)
    );
  };

  return (
    <section
      id="exam-calendar"
      aria-labelledby="calendar-heading"
      className="flex flex-col rounded-lg border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3.5">
        <div>
          <h2
            id="calendar-heading"
            className="text-base font-semibold text-foreground"
          >
            {locale === "gu" ? "પરીક્ષા કેલેન્ડર" : "Exam Calendar"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {locale === "gu" ? currentMonth.labelGu : currentMonth.label}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={monthIdx === 0}
            onClick={() => handleMonthChange(0)}
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={monthIdx === MONTHS.length - 1}
            onClick={() => handleMonthChange(1)}
            aria-label="Next month"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Compact monthly grid */}
      <div className="mt-3.5 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-1 font-mono text-[11px] font-medium text-muted-foreground"
          >
            {day}
          </div>
        ))}

        {Array.from({ length: currentMonth.startOffset }).map((_, i) => (
          <div key={`empty-${i}`} className="h-9" />
        ))}

        {Array.from({ length: currentMonth.days }).map((_, idx) => {
          const day = idx + 1;
          const iso = toIso(currentMonth.year, currentMonth.monthIndex, day);
          const dayEvents = monthEvents.filter((e) => e.dateIso === iso);
          const isSelected = selectedIso === iso;
          const isToday = iso === "2026-12-08";

          return (
            <button
              key={iso}
              type="button"
              onClick={() => setSelectedIso(iso)}
              aria-label={`${iso}${dayEvents.length ? `, ${dayEvents.length} event(s)` : ""}`}
              aria-pressed={isSelected}
              className={cn(
                "relative flex h-9 flex-col items-center justify-center rounded-md font-mono text-xs transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "bg-primary font-semibold text-primary-foreground"
                  : isToday
                    ? "border border-brass bg-accent font-semibold text-foreground"
                    : "text-foreground hover:bg-secondary"
              )}
            >
              <span>{day}</span>
              {dayEvents.length > 0 ? (
                <span className="mt-0.5 flex items-center gap-0.5">
                  {dayEvents.slice(0, 2).map((ev) => (
                    <span
                      key={ev.id}
                      className={cn(
                        "size-1.5 rounded-full",
                        isSelected ? "bg-primary-foreground" : CATEGORY_DOT[ev.category]
                      )}
                    />
                  ))}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Selected date events */}
      <div className="mt-4 flex flex-col gap-2 border-t border-border-subtle pt-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
            {selectedIso}
          </span>
          <Link
            href="/exams/calendar"
            className="text-xs font-medium text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            {locale === "gu" ? "પૂર્ણ કેલેન્ડર" : "Full schedule"}
          </Link>
        </div>

        {selectedEvents.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "પસંદ કરેલી તારીખે કોઈ પરીક્ષા કે અંતિમ તારીખ નથી."
              : "No scheduled exam or deadline on this date."}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {selectedEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-2 rounded-md border border-border-subtle bg-background p-2.5 text-xs"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-medium text-foreground">
                    {locale === "gu" ? ev.titleGu : ev.title}
                  </span>
                  <span className="text-muted-foreground">
                    {ev.authority}
                    {ev.timeIst ? ` · ${ev.timeIst}` : ""}
                  </span>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge variant={ev.confirmed ? "success" : "warning"}>
                    {ev.confirmed
                      ? locale === "gu"
                        ? "નિશ્ચિત"
                        : "Confirmed"
                      : locale === "gu"
                        ? "સંભવિત"
                        : "Tentative"}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {CATEGORY_LABELS[locale][ev.category]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border-subtle pt-3 text-[11px] text-muted-foreground">
        {(["application", "fee", "admit_card", "exam"] as const).map((cat) => (
          <span key={cat} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", CATEGORY_DOT[cat])} />
            <span>{CATEGORY_LABELS[locale][cat]}</span>
          </span>
        ))}
      </div>
    </section>
  );
}
