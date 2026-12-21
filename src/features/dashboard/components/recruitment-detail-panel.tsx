"use client";

import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  RefreshCw,
  Share2,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import type { Recruitment } from "@/features/jobs/types";

interface RecruitmentDetailPanelProps {
  recruitment: Recruitment | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  isSaved: boolean;
  isSaving: boolean;
  saveError: string | null;
  onToggleSave: (recruitmentId: string) => void;
  onDismissSaveError: () => void;
  hideViewFullDetails?: boolean;
  returnQuery?: string;
  onShare?: () => void;
  copied?: boolean;
}

function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function formatNumber(n: number | null | undefined, suffix = ""): string {
  if (typeof n !== "number" || Number.isNaN(n)) return "Not specified in notification";
  return `${n.toLocaleString("en-IN")}${suffix}`;
}

function formatMilestone(label: string | null | undefined, fallback = "Not announced"): string {
  if (!label || !label.trim()) return fallback;
  return label;
}

function formatUrgencyText(daysRemaining: number | null): string | null {
  if (daysRemaining === null || daysRemaining < 0) return null;
  if (daysRemaining === 0) return "Closes today";
  if (daysRemaining === 1) return "Closes tomorrow";
  return `${daysRemaining} days left`;
}

export function RecruitmentDetailPanel({
  recruitment,
  loading,
  error,
  onRetry,
  isSaved,
  isSaving,
  saveError,
  onToggleSave,
  onDismissSaveError,
  hideViewFullDetails = false,
  returnQuery,
  onShare,
  copied = false,
}: RecruitmentDetailPanelProps) {
  if (loading) {
    return (
      <Frame aria-busy="true" aria-label="Loading recruitment details">
        <FramePanel className="flex flex-col gap-4">
          <div className="h-4 w-32 rounded-sm bg-muted" />
          <div className="h-7 w-4/5 rounded-sm bg-muted" />
          <div className="h-12 w-full rounded-md bg-muted" />
          <div className="flex flex-col gap-2 pt-2">
            <div className="h-5 w-full rounded-sm bg-muted" />
            <div className="h-5 w-full rounded-sm bg-muted" />
            <div className="h-5 w-3/4 rounded-sm bg-muted" />
          </div>
        </FramePanel>
      </Frame>
    );
  }

  if (error) {
    return (
      <Frame>
        <FramePanel className="flex flex-col gap-3">
          <Alert variant="destructive">
            <AlertTitle>Unable to load recruitment details</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </FramePanel>
      </Frame>
    );
  }

  if (!recruitment) {
    return (
      <Frame>
        <FramePanel className="flex flex-col gap-2 py-8 text-center">
          <p className="type-job-title text-foreground">Select a recruitment</p>
          <p className="type-meta text-muted-foreground">
            Choose any recruitment from the list to inspect dates, eligibility, vacancies, and official links.
          </p>
        </FramePanel>
      </Frame>
    );
  }

  const urgencyText = formatUrgencyText(recruitment.dates.daysRemaining);
  const isUrgent =
    recruitment.dates.daysRemaining !== null &&
    recruitment.dates.daysRemaining >= 0 &&
    recruitment.dates.daysRemaining <= 7;
  const notificationDoc = recruitment.documents.find((d) => d.kind === "notification");
  const ageSummary =
    recruitment.eligibility.ageMin !== null && recruitment.eligibility.ageMaxGeneral !== null
      ? `${recruitment.eligibility.ageMin}–${recruitment.eligibility.ageMaxGeneral} years`
      : recruitment.eligibility.ageMaxGeneral !== null
        ? `Up to ${recruitment.eligibility.ageMaxGeneral} years`
        : "Check official notification";

  return (
    <Frame>
      <FramePanel className="flex flex-col gap-5">
        {/* Identity Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 type-meta text-muted-foreground">
            <span className="font-semibold text-primary">
              {recruitment.authorityShort}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{recruitment.adNumber}</span>
            {recruitment.jobClass ? (
              <>
                <span aria-hidden="true">·</span>
                <span>Class {recruitment.jobClass}</span>
              </>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onShare ? (
              <button
                type="button"
                onClick={onShare}
                aria-label="Share recruitment"
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
              >
                {copied ? (
                  <Check className="size-4 text-primary" aria-hidden="true" />
                ) : (
                  <Share2 className="size-4" aria-hidden="true" />
                )}
                <span>{copied ? "Copied" : "Share"}</span>
              </button>
            ) : null}

            <button
              type="button"
              disabled={isSaving}
              onClick={() => onToggleSave(recruitment.id)}
              aria-pressed={isSaved}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover active:bg-active disabled:opacity-60"
            >
              {isSaved ? (
                <BookmarkCheck className="size-4 text-primary" aria-hidden="true" />
              ) : (
                <Bookmark className="size-4" aria-hidden="true" />
              )}
              <span>{isSaved ? "Saved" : "Save"}</span>
            </button>
          </div>
        </div>

        {saveError ? (
          <Alert variant="destructive">
            <AlertTitle>Could not update saved state</AlertTitle>
            <AlertDescription className="flex items-center justify-between gap-2">
              <span>{saveError}</span>
              <button
                type="button"
                onClick={onDismissSaveError}
                className="underline type-caption font-medium"
              >
                Dismiss
              </button>
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <h2 className="type-section-heading break-words text-foreground">
            {recruitment.title}
          </h2>
          {recruitment.titleGu && recruitment.titleGu !== recruitment.title ? (
            <p className="type-meta break-words text-muted-foreground">
              {recruitment.titleGu}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 type-meta text-muted-foreground tabular-nums">
            <span>
              {recruitment.vacancies.total !== null
                ? `${recruitment.vacancies.total.toLocaleString("en-IN")} vacancies`
                : "Vacancies: Check official notification"}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {recruitment.publishedIso
                ? `Published ${recruitment.publishedIso}`
                : "Publication date pending"}
            </span>
            {recruitment.employmentType ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{recruitment.employmentType}</span>
              </>
            ) : null}
          </div>
        </div>

        {/* Deadline Banner */}
        <div
          className={
            isUrgent
              ? "flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-urgent px-3 py-2.5 text-urgent-foreground"
              : "flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-selected px-3 py-2.5 text-selected-foreground"
          }
        >
          <span className="inline-flex items-center gap-2 type-body font-medium">
            <Clock className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {recruitment.dates.applicationDeadline.label
                ? `Apply by ${recruitment.dates.applicationDeadline.label}`
                : "Application deadline: Not announced"}
            </span>
          </span>
          {urgencyText ? (
            <span className="type-meta font-semibold tabular-nums">
              {urgencyText}
            </span>
          ) : null}
        </div>

        {/* Primary Summary Table */}
        <section aria-label="Eligibility and key terms" className="flex flex-col gap-2">
          <h3 className="type-body font-semibold text-foreground">
            Eligibility &amp; terms
          </h3>
          <dl className="divide-y divide-border border-t border-b border-border">
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[140px_1fr] sm:gap-3">
              <dt className="type-meta text-muted-foreground">Qualification</dt>
              <dd className="type-body font-medium text-foreground">
                {recruitment.eligibility.educationSummary || "Check official notification"}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[140px_1fr] sm:gap-3">
              <dt className="type-meta text-muted-foreground">Age limit</dt>
              <dd className="type-body font-medium text-foreground tabular-nums">
                {ageSummary}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[140px_1fr] sm:gap-3">
              <dt className="type-meta text-muted-foreground">Salary</dt>
              <dd className="type-body font-medium text-foreground">
                {recruitment.salary.displayLabel || "Not specified in notification"}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[140px_1fr] sm:gap-3">
              <dt className="type-meta text-muted-foreground">Application fee</dt>
              <dd className="type-body font-medium text-foreground">
                {recruitment.fees.generalFee !== "Refer official notification"
                  ? `General: ${recruitment.fees.generalFee} · Reserved: ${recruitment.fees.reservedFee}`
                  : "Check official notification"}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[140px_1fr] sm:gap-3">
              <dt className="type-meta text-muted-foreground">Exam date</dt>
              <dd className="type-body font-medium text-foreground tabular-nums">
                {formatMilestone(recruitment.dates.examDate.label)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Expandable Secondary Sections */}
        <div className="flex flex-col divide-y divide-border rounded-md border border-border">
          <details className="group px-3 py-2.5">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 type-meta font-semibold text-foreground">
              <span>Important dates</span>
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <dl className="mt-2 flex flex-col gap-1.5 border-t border-border pt-2 type-meta tabular-nums">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Application start</dt>
                <dd className="text-foreground">{formatMilestone(recruitment.dates.applicationStart.label)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Application close</dt>
                <dd className="text-foreground">{formatMilestone(recruitment.dates.applicationDeadline.label)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Fee deadline</dt>
                <dd className="text-foreground">{formatMilestone(recruitment.dates.feeDeadline.label)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Admit card</dt>
                <dd className="text-foreground">{formatMilestone(recruitment.dates.admitCardDate.label)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Examination</dt>
                <dd className="text-foreground">{formatMilestone(recruitment.dates.examDate.label)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Result</dt>
                <dd className="text-foreground">{formatMilestone(recruitment.dates.resultDate.label)}</dd>
              </div>
            </dl>
          </details>

          <details className="group px-3 py-2.5">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 type-meta font-semibold text-foreground">
              <span>Vacancy breakdown</span>
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <dl className="mt-2 flex flex-col gap-1.5 border-t border-border pt-2 type-meta tabular-nums">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Total</dt>
                <dd className="text-foreground">{formatNumber(recruitment.vacancies.total)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">General / EWS / SEBC / SC / ST</dt>
                <dd className="text-foreground">
                  {[
                    recruitment.vacancies.general,
                    recruitment.vacancies.ews,
                    recruitment.vacancies.sebc,
                    recruitment.vacancies.sc,
                    recruitment.vacancies.st,
                  ].some((v) => v !== null)
                    ? `${recruitment.vacancies.general ?? "—"} / ${recruitment.vacancies.ews ?? "—"} / ${recruitment.vacancies.sebc ?? "—"} / ${recruitment.vacancies.sc ?? "—"} / ${recruitment.vacancies.st ?? "—"}`
                    : "Not specified in notification"}
                </dd>
              </div>
              {recruitment.vacancies.womenReservationNote ||
              recruitment.vacancies.pwdReservationNote ||
              recruitment.vacancies.exServicemenNote ? (
                <div className="pt-1 text-muted-foreground">
                  {[
                    recruitment.vacancies.womenReservationNote,
                    recruitment.vacancies.pwdReservationNote,
                    recruitment.vacancies.exServicemenNote,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              ) : null}
            </dl>
          </details>

          <details className="group px-3 py-2.5">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 type-meta font-semibold text-foreground">
              <span>Eligibility, salary &amp; selection</span>
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <dl className="mt-2 flex flex-col gap-1.5 border-t border-border pt-2 type-meta">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Age relaxation</dt>
                <dd className="text-right text-foreground">{recruitment.eligibility.ageRelaxationNote}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Experience</dt>
                <dd className="text-right text-foreground">
                  {recruitment.eligibility.experienceRequired ?? "Not specified in notification"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Computer / Language</dt>
                <dd className="text-right text-foreground">
                  {recruitment.eligibility.computerLanguageReq ?? "Not specified in notification"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Pay scale</dt>
                <dd className="text-right text-foreground">
                  {recruitment.salary.regularPayScale ?? recruitment.salary.fixedPayPeriod ?? "Not specified in notification"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Selection stages</dt>
                <dd className="text-right text-foreground">
                  {recruitment.selectionStages.length > 0
                    ? recruitment.selectionStages.join(" → ")
                    : "Check official notification"}
                </dd>
              </div>
            </dl>
          </details>

          <details className="group px-3 py-2.5">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 type-meta font-semibold text-foreground">
              <span>Official resources ({recruitment.documents.length})</span>
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="mt-2 flex flex-col gap-1.5 border-t border-border pt-2 type-meta">
              {recruitment.documents.length > 0 ? (
                recruitment.documents.map((doc) => (
                  <a
                    key={doc.id}
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center justify-between gap-2 rounded-sm px-1 text-primary hover:underline"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <FileText className="size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{doc.title}</span>
                    </span>
                    <Badge variant="outline">{doc.kind}</Badge>
                  </a>
                ))
              ) : (
                <p className="text-muted-foreground">
                  No attached PDF yet. Use the official portal link below.
                </p>
              )}
            </div>
          </details>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-1">
          {isSafeHttpUrl(recruitment.sourceUrl) &&
          recruitment.status !== "closed" &&
          recruitment.status !== "cancelled" &&
          recruitment.status !== "postponed" ? (
            <a
              href={recruitment.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 type-body font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active"
            >
              <span>Apply on official website</span>
              <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-md border border-border bg-disabled px-4 type-body font-medium text-disabled-foreground"
            >
              {recruitment.status === "closed"
                ? "Applications closed"
                : recruitment.status === "cancelled"
                  ? "Recruitment cancelled"
                  : recruitment.status === "postponed"
                    ? "Recruitment postponed"
                    : "Official portal link unavailable"}
            </button>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {notificationDoc && isSafeHttpUrl(notificationDoc.url) ? (
              <a
                href={notificationDoc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
              >
                <FileText className="size-4 shrink-0" aria-hidden="true" />
                <span>Official notification</span>
              </a>
            ) : null}

            {!hideViewFullDetails ? (
              <Link
                href={
                  returnQuery
                    ? `/jobs/${recruitment.slug}?returnTo=${encodeURIComponent(returnQuery)}`
                    : `/jobs/${recruitment.slug}`
                }
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border border-input bg-card px-3 type-meta font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
              >
                <span>View full details</span>
              </Link>
            ) : null}
          </div>
        </div>
      </FramePanel>
    </Frame>
  );
}
