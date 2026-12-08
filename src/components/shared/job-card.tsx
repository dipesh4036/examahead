"use client";

import * as React from "react";
import { ArrowUpRight, Bookmark, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  EligibilityBadge,
  RecruitmentStatusBadge,
  type EligibilityState,
  type RecruitmentStatus,
} from "@/components/shared/status-badges";

export interface JobCardProps {
  title: string;
  authority: string;
  adNumber: string;
  postClass: string;
  vacancies: string;
  qualification: string;
  salary: string;
  applicationDeadline: string;
  feeDeadline: string;
  examDate: string;
  status: RecruitmentStatus;
  eligibility: EligibilityState;
  eligibilityReason?: string;
  officialPdfHref?: string;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  onViewDetails?: () => void;
  className?: string;
}

export function JobCard({
  title,
  authority,
  adNumber,
  postClass,
  vacancies,
  qualification,
  salary,
  applicationDeadline,
  feeDeadline,
  examDate,
  status,
  eligibility,
  eligibilityReason,
  officialPdfHref = "#official-pdf",
  bookmarked = false,
  onToggleBookmark,
  onViewDetails,
  className,
}: JobCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <RecruitmentStatusBadge status={status} />
              <EligibilityBadge state={eligibility} />
              <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                {adNumber}
              </span>
            </div>
            <CardTitle className="text-base leading-snug">{title}</CardTitle>
            <CardDescription className="text-sm">{authority}</CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-pressed={bookmarked}
            aria-label={bookmarked ? "Remove bookmark" : "Bookmark exam"}
            onClick={onToggleBookmark}
          >
            <Bookmark
              className={cn(bookmarked && "fill-primary text-primary")}
              aria-hidden="true"
            />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-x-6 gap-y-3 border-t border-border-subtle pt-4 text-sm sm:grid-cols-2">
        <div>
          <span className="block text-xs text-muted-foreground">Class</span>
          <span className="font-medium text-foreground">{postClass}</span>
        </div>
        <div>
          <span className="block text-xs text-muted-foreground">Vacancies</span>
          <span className="font-mono font-semibold text-foreground tabular-nums">
            {vacancies}
          </span>
        </div>
        <div>
          <span className="block text-xs text-muted-foreground">
            Application deadline
          </span>
          <span className="font-mono text-xs font-medium text-foreground tabular-nums">
            {applicationDeadline}
          </span>
        </div>
        <div>
          <span className="block text-xs text-muted-foreground">Fee deadline</span>
          <span className="font-mono text-xs font-medium text-foreground tabular-nums">
            {feeDeadline}
          </span>
        </div>
        <div>
          <span className="block text-xs text-muted-foreground">Exam date</span>
          <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
            {examDate}
          </span>
        </div>
        <div>
          <span className="block text-xs text-muted-foreground">Pay</span>
          <span className="font-mono text-xs font-medium text-foreground tabular-nums">
            {salary}
          </span>
        </div>
        <div className="sm:col-span-2">
          <span className="block text-xs text-muted-foreground">
            Qualification
          </span>
          <span className="font-medium text-foreground">{qualification}</span>
        </div>
        {eligibilityReason ? (
          <p className="sm:col-span-2 text-xs leading-relaxed text-muted-foreground">
            {eligibilityReason}
          </p>
        ) : null}
      </CardContent>

      <CardFooter className="mt-auto justify-between border-t border-border-subtle pt-4">
        <a
          href={officialPdfHref}
          onClick={(e) => {
            if (officialPdfHref.startsWith("#")) e.preventDefault();
          }}
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <FileText className="size-4" aria-hidden="true" />
          <span>Official PDF</span>
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </a>
        <Button type="button" size="sm" variant="default" onClick={onViewDetails}>
          View details
        </Button>
      </CardFooter>
    </Card>
  );
}
