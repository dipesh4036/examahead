"use client";

import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  ExternalLink,
  FileText,
  Info,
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
  fullPageMode?: boolean;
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

function isDirectApplicationPortalUrl(raw: string | null | undefined): boolean {
  if (!isSafeHttpUrl(raw)) return false;
  try {
    const parsed = new URL(raw!);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    return (
      host === "ojas.gujarat.gov.in" ||
      host === "gpsc-ojas.gujarat.gov.in" ||
      host === "hc-ojas.gujarat.gov.in" ||
      path.includes("apply") ||
      path.includes("advtlist")
    );
  } catch {
    return false;
  }
}

function formatDate30Dec2026(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const dt = new Date(`${trimmed}T00:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(dt);
    }
  }
  return trimmed.replace(/^[A-Za-z]+,\s*/, "");
}

function formatUrgencyText(daysRemaining: number | null): string | null {
  if (daysRemaining === null || daysRemaining < 0) return null;
  if (daysRemaining === 0) return "Closes today";
  if (daysRemaining === 1) return "Closes tomorrow";
  return `${daysRemaining} days left`;
}

function getStatusBadgeProps(
  status: Recruitment["status"],
  hasDeadline: boolean
): { label: string; variant: "success-light" | "warning-light" | "destructive-light" | "outline" } {
  switch (status) {
    case "closing_soon":
      return { label: "Closing soon", variant: "warning-light" };
    case "closed":
      return { label: "Closed", variant: "destructive-light" };
    case "cancelled":
      return { label: "Cancelled", variant: "destructive-light" };
    case "postponed":
      return { label: "Postponed", variant: "outline" };
    case "upcoming":
      return { label: hasDeadline ? "Upcoming" : "Deadline pending", variant: "outline" };
    default:
      return { label: "Open", variant: "success-light" };
  }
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
  fullPageMode = false,
}: RecruitmentDetailPanelProps) {
  if (loading) {
    return (
      <Frame aria-busy="true" aria-label="Loading recruitment details">
        <FramePanel className="flex flex-col gap-4">
          <div className="h-4 w-36 rounded-sm bg-muted" />
          <div className="h-7 w-4/5 rounded-sm bg-muted" />
          <div className="h-11 w-full rounded-md bg-muted" />
          <div className="flex flex-col gap-2 pt-2">
            <div className="h-5 w-full rounded-sm bg-muted" />
            <div className="h-5 w-5/6 rounded-sm bg-muted" />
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
            Choose any recruitment from the list to preview key dates, eligibility, and official links.
          </p>
        </FramePanel>
      </Frame>
    );
  }

  const deadlineFormatted =
    formatDate30Dec2026(recruitment.dates.applicationDeadlineIso) ??
    formatDate30Dec2026(recruitment.dates.applicationDeadline.label);
  const statusMeta = getStatusBadgeProps(recruitment.status, Boolean(deadlineFormatted));
  const urgencyText = formatUrgencyText(recruitment.dates.daysRemaining);
  const isUrgent =
    recruitment.dates.daysRemaining !== null &&
    recruitment.dates.daysRemaining >= 0 &&
    recruitment.dates.daysRemaining <= 7;
  const publishedFormatted = formatDate30Dec2026(recruitment.publishedIso);
  const notificationDoc = recruitment.documents.find(
    (d) => d.kind === "notification" && isSafeHttpUrl(d.url)
  );

  const isOpenForApplication =
    recruitment.status !== "closed" &&
    recruitment.status !== "cancelled" &&
    recruitment.status !== "postponed";
  const hasDirectApplyUrl =
    isOpenForApplication && isDirectApplicationPortalUrl(recruitment.sourceUrl);
  const hasGenericSourceUrl =
    !hasDirectApplyUrl && isSafeHttpUrl(recruitment.sourceUrl);

  // Extract only genuinely populated fields; collect missing items for one consolidated notice
  const missingFields: string[] = [];

  const qualification =
    recruitment.eligibility.educationSummary &&
    recruitment.eligibility.educationSummary !== "Verify official notification PDF"
      ? recruitment.eligibility.educationSummary
      : null;
  if (!qualification) missingFields.push("Qualification");

  const hasVacancyTotal = typeof recruitment.vacancies.total === "number";
  const categoryParts = [
    recruitment.vacancies.general !== null ? `Gen: ${recruitment.vacancies.general}` : null,
    recruitment.vacancies.ews !== null ? `EWS: ${recruitment.vacancies.ews}` : null,
    recruitment.vacancies.sebc !== null ? `SEBC: ${recruitment.vacancies.sebc}` : null,
    recruitment.vacancies.sc !== null ? `SC: ${recruitment.vacancies.sc}` : null,
    recruitment.vacancies.st !== null ? `ST: ${recruitment.vacancies.st}` : null,
  ].filter(Boolean);
  const vacancyText = hasVacancyTotal
    ? categoryParts.length > 0
      ? `${recruitment.vacancies.total!.toLocaleString("en-IN")} (${categoryParts.join(" · ")})`
      : `${recruitment.vacancies.total!.toLocaleString("en-IN")} posts`
    : null;
  if (!vacancyText) missingFields.push("Vacancies");

  const ageText =
    recruitment.eligibility.ageMin !== null && recruitment.eligibility.ageMaxGeneral !== null
      ? `${recruitment.eligibility.ageMin}–${recruitment.eligibility.ageMaxGeneral} years`
      : recruitment.eligibility.ageMaxGeneral !== null
        ? `Up to ${recruitment.eligibility.ageMaxGeneral} years`
        : null;
  if (!ageText) missingFields.push("Age limit");

  const salaryText =
    recruitment.salary.regularPayScale ??
    (recruitment.salary.displayLabel &&
    recruitment.salary.displayLabel !== "As per official notification"
      ? recruitment.salary.displayLabel
      : null);
  if (!salaryText) missingFields.push("Salary");

  const feeText =
    recruitment.fees.generalFee !== "Refer official notification"
      ? `General: ${recruitment.fees.generalFee} · Reserved: ${recruitment.fees.reservedFee}`
      : null;
  if (!feeText) missingFields.push("Application fees");

  const announcedDates = [
    {
      label: "Application start",
      value: formatDate30Dec2026(recruitment.dates.applicationStart.label),
    },
    {
      label: "Fee deadline",
      value: formatDate30Dec2026(recruitment.dates.feeDeadline.label),
    },
    {
      label: "Admit card",
      value: formatDate30Dec2026(recruitment.dates.admitCardDate.label),
    },
    {
      label: "Exam date",
      value: formatDate30Dec2026(recruitment.dates.examDate.label),
    },
    {
      label: "Result date",
      value: formatDate30Dec2026(recruitment.dates.resultDate.label),
    },
  ].filter((d): d is { label: string; value: string } => Boolean(d.value));
  if (!recruitment.dates.examDate.label) missingFields.push("Exam date");

  const selectionText =
    recruitment.selectionStages.length > 0
      ? recruitment.selectionStages.join(" → ")
      : null;
  if (!selectionText) missingFields.push("Selection process");

  return (
    <Frame>
      <FramePanel className="flex flex-col gap-5">
        {/* 1 & 3. Board + Advt Number + Save/Share Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 type-meta text-muted-foreground">
            <span className="font-semibold text-primary">
              {recruitment.authorityShort}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{recruitment.adNumber}</span>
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

        {/* 2. Prominent Recruitment Title + 4. Application Status */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            {recruitment.jobClass ? (
              <Badge variant="outline">Class {recruitment.jobClass}</Badge>
            ) : null}
            {publishedFormatted ? (
              <span className="type-caption text-muted-foreground tabular-nums">
                Published {publishedFormatted}
              </span>
            ) : null}
          </div>

          <h2 className="type-section-heading break-words text-foreground">
            {recruitment.title}
          </h2>
          {recruitment.titleGu && recruitment.titleGu !== recruitment.title ? (
            <p className="type-body break-words text-muted-foreground">
              {recruitment.titleGu}
            </p>
          ) : null}
        </div>

        {/* 5. Deadline & Remaining Days */}
        {deadlineFormatted ? (
          <div
            className={
              isUrgent
                ? "flex flex-wrap items-center justify-between gap-2 rounded-md bg-urgent px-3 py-2.5 text-urgent-foreground"
                : "flex flex-wrap items-center justify-between gap-2 rounded-md bg-selected px-3 py-2.5 text-selected-foreground"
            }
          >
            <span className="inline-flex items-center gap-2 type-body font-medium tabular-nums">
              <Clock className="size-4 shrink-0" aria-hidden="true" />
              <span>Apply by {deadlineFormatted}</span>
            </span>
            {urgencyText ? (
              <span className="type-meta font-semibold tabular-nums">
                {urgencyText}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* 6. Primary Actions Visible Without Scrolling */}
        <div className="flex flex-wrap items-center gap-2">
          {hasDirectApplyUrl ? (
            <a
              href={recruitment.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-4 type-body font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active"
            >
              <span>Apply Online</span>
              <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            </a>
          ) : hasGenericSourceUrl ? (
            <a
              href={recruitment.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-4 type-body font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active"
            >
              <span>Official source</span>
              <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex min-h-11 flex-1 cursor-not-allowed items-center justify-center rounded-md border border-border bg-disabled px-4 type-body font-medium text-disabled-foreground"
            >
              {isOpenForApplication ? "Official link unavailable" : statusMeta.label}
            </button>
          )}

          {notificationDoc ? (
            <a
              href={notificationDoc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border border-input bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
            >
              <FileText className="size-4 shrink-0" aria-hidden="true" />
              <span>Official PDF</span>
            </a>
          ) : null}
        </div>

        {/* 7. Clean Key-Value Details (Unavailable Optional Rows Hidden) */}
        {(qualification ||
          vacancyText ||
          ageText ||
          salaryText ||
          feeText ||
          selectionText ||
          announcedDates.length > 0) ? (
          <dl className="divide-y divide-border border-t border-b border-border">
            {qualification ? (
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-3">
                <dt className="type-meta text-muted-foreground">Qualification</dt>
                <dd className="type-body font-medium text-foreground">{qualification}</dd>
              </div>
            ) : null}

            {vacancyText ? (
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-3">
                <dt className="type-meta text-muted-foreground">Vacancies</dt>
                <dd className="type-body font-medium text-foreground tabular-nums">{vacancyText}</dd>
              </div>
            ) : null}

            {ageText ? (
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-3">
                <dt className="type-meta text-muted-foreground">Age limit</dt>
                <dd className="type-body font-medium text-foreground tabular-nums">{ageText}</dd>
              </div>
            ) : null}

            {salaryText ? (
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-3">
                <dt className="type-meta text-muted-foreground">Salary</dt>
                <dd className="type-body font-medium text-foreground">{salaryText}</dd>
              </div>
            ) : null}

            {feeText ? (
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-3">
                <dt className="type-meta text-muted-foreground">Application fees</dt>
                <dd className="type-body font-medium text-foreground">{feeText}</dd>
              </div>
            ) : null}

            {selectionText ? (
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-3">
                <dt className="type-meta text-muted-foreground">Selection process</dt>
                <dd className="type-body font-medium text-foreground">{selectionText}</dd>
              </div>
            ) : null}

            {announcedDates.map((d) => (
              <div
                key={d.label}
                className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-3"
              >
                <dt className="type-meta text-muted-foreground">{d.label}</dt>
                <dd className="type-body font-medium text-foreground tabular-nums">{d.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {/* Full Page Extra Sections: Documents & Syllabus when available */}
        {fullPageMode && recruitment.documents.length > 0 ? (
          <section aria-label="Official documents" className="flex flex-col gap-2">
            <h3 className="type-body font-semibold text-foreground">
              Official documents
            </h3>
            <ul className="divide-y divide-border border-t border-b border-border">
              {recruitment.documents.map((doc) => (
                <li key={doc.id} className="py-2.5">
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 w-full items-center justify-between gap-2 text-primary hover:underline"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2 type-body">
                      <FileText className="size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{doc.title}</span>
                    </span>
                    <Badge variant="outline">{doc.kind}</Badge>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* One Compact Contextual Missing-Information Note */}
        {missingFields.length > 0 ? (
          <p className="type-caption text-muted-foreground">
            <Info className="mr-1.5 inline size-3.5 align-text-bottom" aria-hidden="true" />
            Not yet specified in official source: {missingFields.join(", ")}.
          </p>
        ) : null}

        {/* 14. View Full Recruitment Details */}
        {!hideViewFullDetails ? (
          <Link
            href={
              returnQuery
                ? `/jobs/${recruitment.slug}?returnTo=${encodeURIComponent(returnQuery)}`
                : `/jobs/${recruitment.slug}`
            }
            className="inline-flex min-h-11 w-full items-center justify-center rounded-md border border-input bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-hover active:bg-active"
          >
            View full recruitment details
          </Link>
        ) : null}

        {/* Source Attribution & Government Independence Disclaimer */}
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 type-caption text-muted-foreground">
            <span>
              Official source: {recruitment.authority || recruitment.authorityShort}
              {publishedFormatted ? ` · Published ${publishedFormatted}` : ""}
            </span>
            <Link
              href={`/report-incorrect-information?slug=${encodeURIComponent(recruitment.slug)}`}
              className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
            >
              Report incorrect info
            </Link>
          </div>
          <p className="type-caption text-muted-foreground">
            ExamAhead is an independent educational information platform. It is not affiliated with, endorsed by, or operated by any government authority. Always verify information through official notifications before applying.
          </p>
        </div>
      </FramePanel>
    </Frame>
  );
}
