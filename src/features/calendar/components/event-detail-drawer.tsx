"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  Calendar,
  Download,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { DashboardLocale } from "@/features/dashboard/types";
import type {
  CalendarEventStatus,
  CalendarEventType,
  ExamCalendarEvent,
} from "@/features/calendar/types";
import {
  downloadIcsFile,
  generateIcsContent,
} from "@/features/calendar/utils/ics";

export const STATUS_BADGE: Record<
  CalendarEventStatus,
  { label: string; labelGu: string; variant: "success" | "warning" | "danger" | "neutral" }
> = {
  confirmed: { label: "Confirmed", labelGu: "નિશ્ચિત", variant: "success" },
  tentative: { label: "Tentative", labelGu: "સંભવિત", variant: "warning" },
  postponed: { label: "Postponed", labelGu: "મુલતવી", variant: "warning" },
  cancelled: { label: "Cancelled", labelGu: "રદ", variant: "danger" },
};

export const TYPE_LABELS: Record<
  CalendarEventType,
  { label: string; labelGu: string }
> = {
  application_start: { label: "App Opens", labelGu: "અરજી શરૂ" },
  application_close: { label: "App Closes", labelGu: "અરજી અંતિમ" },
  fee_deadline: { label: "Fee Deadline", labelGu: "ફી અંતિમ" },
  admit_card: { label: "Admit Card", labelGu: "કોલ લેટર" },
  exam: { label: "Exam", labelGu: "પરીક્ષા" },
  doc_verification: { label: "Doc Verification", labelGu: "દસ્તાવેજ ચકાસણી" },
  result: { label: "Result", labelGu: "પરિણામ" },
};

interface EventDetailDrawerProps {
  event: ExamCalendarEvent | null;
  onClose: () => void;
  locale: DashboardLocale;
  isAuthenticated: boolean;
  isTracked: boolean;
  onToggleTrack: (recruitmentId: string) => void;
  hasConfirmedClash: boolean;
  hasSameDayConflict: boolean;
}

export function EventDetailDrawer({
  event,
  onClose,
  locale,
  isAuthenticated,
  isTracked,
  onToggleTrack,
  hasConfirmedClash,
  hasSameDayConflict,
}: EventDetailDrawerProps) {
  return (
    <Sheet open={Boolean(event)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" closeLabel="Close event details">
        {event ? (
          <>
            <SheetHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">{event.authorityShort}</Badge>
                <Badge variant={STATUS_BADGE[event.status].variant}>
                  {locale === "gu"
                    ? STATUS_BADGE[event.status].labelGu
                    : STATUS_BADGE[event.status].label}
                </Badge>
                {event.adNumber !== "N/A" ? (
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {event.adNumber}
                  </span>
                ) : null}
              </div>
              <SheetTitle className="pt-1">
                {locale === "gu" ? event.titleGu : event.title}
              </SheetTitle>
              <SheetDescription>
                {locale === "gu"
                  ? TYPE_LABELS[event.type].labelGu
                  : TYPE_LABELS[event.type].label}{" "}
                · {event.dateIso}
                {event.startTimeIst ? ` · ${event.startTimeIst} IST` : ""}
              </SheetDescription>
            </SheetHeader>

            <SheetBody className="flex flex-col gap-4 text-sm">
              {hasConfirmedClash ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-warning-foreground/30 bg-warning p-3 text-xs text-warning-foreground"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Confirmed schedule overlap: another examination overlaps this exact IST time window.
                  </span>
                </div>
              ) : hasSameDayConflict ? (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-md border border-border bg-secondary p-3 text-xs text-foreground"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-foreground" aria-hidden="true" />
                  <span>
                    Possible same-day conflict: another examination falls on this date without published start/end times.
                  </span>
                </div>
              ) : null}

              <p className="leading-relaxed text-muted-foreground">
                {locale === "gu" ? event.summaryGu : event.summary}
              </p>

              <div className="rounded-md border border-border bg-background p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Verification</span>
                  <span className="font-medium capitalize text-foreground">
                    {event.verificationStatus.replace("_", " ")}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Timezone</span>
                  <span className="font-mono text-foreground">Asia/Kolkata (IST)</span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {event.recruitmentSlug ? (
                  <Link
                    href={`/jobs/${event.recruitmentSlug}`}
                    onClick={onClose}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-10"
                  >
                    <Calendar className="size-4" aria-hidden="true" />
                    <span>View Related Recruitment</span>
                  </Link>
                ) : null}

                <div className="grid grid-cols-2 gap-2">
                  {event.recruitmentId ? (
                    isAuthenticated ? (
                      <Button
                        type="button"
                        variant={isTracked ? "secondary" : "outline"}
                        size="default"
                        className="min-h-11 sm:min-h-10"
                        aria-pressed={isTracked}
                        onClick={() => onToggleTrack(event.recruitmentId)}
                      >
                        <Bookmark
                          className={cn(
                            "size-4",
                            isTracked && "fill-primary text-primary",
                          )}
                          aria-hidden="true"
                        />
                        <span>{isTracked ? "Tracked" : "Track Exam"}</span>
                      </Button>
                    ) : (
                      <Link
                        href="/login?callbackUrl=%2Fexams%2Fcalendar"
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-10"
                      >
                        Sign in to Track
                      </Link>
                    )
                  ) : (
                    <span className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-secondary px-3 text-xs text-muted-foreground sm:min-h-10">
                      No linked job
                    </span>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    className="min-h-11 sm:min-h-10"
                    onClick={() =>
                      downloadIcsFile(
                        `${event.id}.ics`,
                        generateIcsContent([event]),
                      )
                    }
                  >
                    <Download className="size-4" aria-hidden="true" />
                    <span>Export .ics</span>
                  </Button>
                </div>

                {event.officialUrl ? (
                  <a
                    href={event.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-link hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Open Official Source</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </SheetBody>

            <SheetFooter>
              <SheetClose render={<Button variant="outline" className="w-full" />}>
                Close
              </SheetClose>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
