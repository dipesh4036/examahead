"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ExternalLink,
  FileText,
  MailOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer } from "@/components/layout/primitives";
import { DataTrustBadge } from "@/components/shared/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { MOCK_RECRUITMENTS } from "@/features/jobs/data/mock-jobs";
import type { RecruitmentUpdate } from "@/features/updates/types";

export function UpdateDetailsView({ update }: { update: RecruitmentUpdate }) {
  const {
    locale,
    readUpdateIds,
    markUpdateRead,
    toggleUpdateRead,
    bookmarkedUpdateIds,
    toggleUpdateBookmark,
  } = useDashboard();

  React.useEffect(() => {
    markUpdateRead(update.id);
  }, [markUpdateRead, update.id]);

  const isRead = readUpdateIds.includes(update.id);
  const isBookmarked = bookmarkedUpdateIds.includes(update.id);
  const relatedJob = MOCK_RECRUITMENTS.find(
    (j) => j.id === update.recruitmentId
  );

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/updates"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to all updates</span>
          </Link>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {update.publishedLabel}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{update.authorityShort}</Badge>
              <Badge variant="info">
                {locale === "gu" ? update.typeLabelGu : update.typeLabel}
              </Badge>
              <DataTrustBadge
                state={
                  update.verificationStatus === "verified" ? "verified" : "extracted"
                }
              />
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {update.adNumber}
              </span>
            </div>
            <h1 className="font-serif text-2xl leading-tight font-normal tracking-[-0.02em] text-foreground md:text-[34px]">
              {locale === "gu" ? update.titleGu : update.title}
            </h1>
            <p className="text-sm text-muted-foreground">{update.authorityFull}</p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={isRead}
              onClick={() => toggleUpdateRead(update.id)}
            >
              {isRead ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <MailOpen className="size-4" aria-hidden="true" />
              )}
              <span>{isRead ? "Read" : "Mark unread"}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={isBookmarked}
              onClick={() => toggleUpdateBookmark(update.id)}
            >
              <Bookmark
                className={cn(
                  "size-4",
                  isBookmarked && "fill-primary text-primary"
                )}
                aria-hidden="true"
              />
              <span>{isBookmarked ? "Saved" : "Save"}</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">
              Notice Summary
            </h2>
            <p className="text-sm leading-relaxed text-foreground">
              {locale === "gu" ? update.shortDescriptionGu : update.shortDescription}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {locale === "gu" ? update.fullDetailsGu : update.fullDetails}
            </p>
            {update.pdfPageRef ? (
              <p className="font-mono text-xs text-muted-foreground">
                Source reference: {update.pdfPageRef}
              </p>
            ) : null}
          </section>

          {/* Corrigendum Old vs Revised table — rendered ONLY when available */}
          {update.corrigendumChanges && update.corrigendumChanges.length > 0 ? (
            <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
              <h2 className="text-base font-semibold text-foreground">
                Corrigendum Comparison (Original vs. Revised)
              </h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field</TableHead>
                    <TableHead>Original</TableHead>
                    <TableHead>Revised</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {update.corrigendumChanges.map((diff) => (
                    <TableRow key={diff.field}>
                      <TableCell className="font-medium">
                        {locale === "gu" ? diff.fieldGu : diff.field}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {diff.oldValue ?? "Not specified"}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {diff.newValue ?? "Not specified"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          ) : null}
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Official Documents
            </h2>
            <a
              href={update.officialPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              <FileText className="size-4" aria-hidden="true" />
              <span>Open Official PDF</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <a
              href={update.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-brass-text hover:underline"
            >
              <span>Visit {update.authorityShort} Portal</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>

          {relatedJob ? (
            <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 text-sm">
              <h2 className="text-sm font-semibold text-foreground">
                Related Recruitment
              </h2>
              <p className="font-medium text-foreground">
                {locale === "gu" ? relatedJob.titleGu : relatedJob.title}
              </p>
              <dl className="flex flex-col gap-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">App deadline</dt>
                  <dd className="font-mono font-medium tabular-nums">
                    {relatedJob.dates.applicationDeadline.label ?? "Not announced"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Fee deadline</dt>
                  <dd className="font-mono font-medium tabular-nums">
                    {relatedJob.dates.feeDeadline.label ?? "Not announced"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Exam date</dt>
                  <dd className="font-mono font-medium tabular-nums">
                    {relatedJob.dates.examDate.label ?? "Not announced"}
                  </dd>
                </div>
              </dl>
              <Link
                href={`/jobs/${relatedJob.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <span>Open recruitment details</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </aside>
      </div>
    </PageContainer>
  );
}
