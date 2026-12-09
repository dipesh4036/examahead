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
import { Badge } from "@/components/ui/badge";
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
  isTracked: boolean;
  onToggleTrack: (recruitmentId: string) => void;
  hasClash: boolean;
}

export function EventDetailDrawer({
  event,
  onClose,
  locale,
  isTracked,
  onToggleTrack,
  hasClash,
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
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {event.adNumber}
                </span>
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
              {hasClash ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-warning-foreground/30 bg-warning p-3 text-xs text-warning-foreground"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Schedule clash detected: another examination overlaps this date and time window.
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
                <Link
                  href={`/jobs/${event.recruitmentSlug}`}
                  onClick={onClose}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  <Calendar className="size-4" aria-hidden="true" />
                  <span>View Related Recruitment</span>
                </Link>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={isTracked ? "secondary" : "outline"}
                    size="default"
                    aria-pressed={isTracked}
                    onClick={() => onToggleTrack(event.recruitmentId)}
                  >
                    <Bookmark
                      className={cn("size-4", isTracked && "fill-primary text-primary")}
                      aria-hidden="true"
                    />
                    <span>{isTracked ? "Tracked" : "Track Exam"}</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={() =>
                      downloadIcsFile(
                        `${event.id}.ics`,
                        generateIcsContent([event])
                      )
                    }
                  >
                    <Download className="size-4" aria-hidden="true" />
                    <span>Add .ics</span>
                  </Button>
                </div>

                <a
                  href={event.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 text-xs font-medium text-brass-text hover:underline"
                >
                  <span>Official Notification Portal</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </SheetBody>

            <SheetFooter>
              <SheetClose render={<Button variant="outline">Close</Button>} />
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
