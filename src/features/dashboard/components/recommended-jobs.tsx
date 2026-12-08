"use client";

import * as React from "react";
import { Bookmark, ExternalLink, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { EligibilityBadge } from "@/components/shared/status-badges";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { MOCK_JOBS } from "@/features/dashboard/data/mock-data";
import type { DepartmentCode } from "@/features/dashboard/types";

const DEPARTMENTS: { value: DepartmentCode; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "GPSC", label: "GPSC" },
  { value: "GSSSB", label: "GSSSB" },
  { value: "GPSSB", label: "GPSSB" },
  { value: "OTHER", label: "Other" },
];

export function RecommendedJobs() {
  const {
    locale,
    departmentFilter,
    setDepartmentFilter,
    eligibilityFilter,
    setEligibilityFilter,
    savedOnly,
    setSavedOnly,
    bookmarkedIds,
    toggleBookmark,
    selectedJobId,
    setSelectedJobId,
  } = useDashboard();

  const filteredJobs = MOCK_JOBS.filter((job) => {
    if (departmentFilter !== "ALL" && job.department !== departmentFilter) {
      return false;
    }
    if (eligibilityFilter !== "ALL" && job.eligibility !== eligibilityFilter) {
      return false;
    }
    if (savedOnly && !bookmarkedIds.includes(job.id)) {
      return false;
    }
    return true;
  });

  const activeJob = MOCK_JOBS.find((j) => j.id === selectedJobId) ?? null;

  return (
    <section
      id="recommended-jobs"
      aria-labelledby="jobs-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-border-subtle pb-4 lg:flex-row lg:items-center">
        <div>
          <h2 id="jobs-heading" className="text-base font-semibold text-foreground">
            {locale === "gu" ? "ભલામણ કરેલ ભરતીઓ" : "Recommended Recruitment"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "તમારી પ્રોફાઇલ અને પસંદગીના બોર્ડ મુજબ (નમૂનારૂપ ડેટા)"
              : "Matched to your profile and followed Gujarat boards (Mock data)"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DEPARTMENTS.map((dept) => {
            const active = departmentFilter === dept.value;
            return (
              <Button
                key={dept.value}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => setDepartmentFilter(dept.value)}
                aria-pressed={active}
              >
                {dept.label}
              </Button>
            );
          })}
          <Button
            type="button"
            size="sm"
            variant={savedOnly ? "secondary" : "outline"}
            onClick={() => setSavedOnly(!savedOnly)}
            aria-pressed={savedOnly}
          >
            <Bookmark
              className={cn("size-3.5", savedOnly && "fill-primary text-primary")}
              aria-hidden="true"
            />
            <span>
              {locale === "gu" ? "સાચવેલી" : "Saved"} ({bookmarkedIds.length})
            </span>
          </Button>
        </div>
      </div>

      {eligibilityFilter !== "ALL" ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-secondary/60 px-3 py-2 text-xs">
          <span>
            Filtered by eligibility:{" "}
            <strong className="font-semibold">
              {eligibilityFilter.replace("_", " ")}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => setEligibilityFilter("ALL")}
            className="inline-flex items-center gap-1 font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <X className="size-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      ) : null}

      {filteredJobs.length === 0 ? (
        <EmptyState
          title={
            locale === "gu"
              ? "કોઈ ભરતી મળી નથી"
              : "No matching recruitment found"
          }
          description={
            locale === "gu"
              ? "બધી ભરતીઓ જોવા માટે ફિલ્ટર રીસેટ કરો."
              : "Adjust department, eligibility, or saved filters to see all available mock posts."
          }
          actionLabel={locale === "gu" ? "ફિલ્ટર રીસેટ કરો" : "Reset filters"}
          onAction={() => {
            setDepartmentFilter("ALL");
            setEligibilityFilter("ALL");
            setSavedOnly(false);
          }}
        />
      ) : (
        <div className="flex flex-col divide-y divide-border-subtle">
          {filteredJobs.map((job) => {
            const isBookmarked = bookmarkedIds.includes(job.id);
            return (
              <article
                key={job.id}
                className="flex flex-col justify-between gap-4 py-4 first:pt-1 last:pb-1 lg:flex-row lg:items-center"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{job.department}</Badge>
                    <EligibilityBadge state={job.eligibility} />
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {job.adNumber}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-foreground md:text-base">
                    {locale === "gu" ? job.titleGu : job.title}
                  </h3>

                  <p className="text-xs text-muted-foreground">{job.authority}</p>

                  <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      <strong className="font-medium text-foreground">
                        {locale === "gu" ? "લાયકાત:" : "Qualification:"}
                      </strong>{" "}
                      {locale === "gu" ? job.qualificationGu : job.qualification}
                    </span>
                    <span className="font-mono tabular-nums">
                      <strong className="font-sans font-medium text-foreground">
                        {locale === "gu" ? "જગ્યાઓ:" : "Vacancies:"}
                      </strong>{" "}
                      {job.vacancies}
                    </span>
                    <span className="font-mono tabular-nums">
                      <strong className="font-sans font-medium text-foreground">
                        {locale === "gu" ? "પગાર:" : "Pay:"}
                      </strong>{" "}
                      {job.salary}
                    </span>
                    <span className="font-mono tabular-nums">
                      <strong className="font-sans font-medium text-foreground">
                        {locale === "gu" ? "અંતિમ તારીખ:" : "Last date:"}
                      </strong>{" "}
                      {job.lastDate}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-pressed={isBookmarked}
                    aria-label={
                      isBookmarked
                        ? `Remove bookmark for ${job.title}`
                        : `Bookmark ${job.title}`
                    }
                    onClick={() => toggleBookmark(job.id)}
                  >
                    <Bookmark
                      className={cn(
                        "size-4",
                        isBookmarked && "fill-primary text-primary"
                      )}
                      aria-hidden="true"
                    />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedJobId(job.id)}
                  >
                    {locale === "gu" ? "વિગતો જુઓ" : "View details"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Recruitment Detail Modal */}
      <Dialog
        open={Boolean(activeJob)}
        onOpenChange={(open) => {
          if (!open) setSelectedJobId(null);
        }}
      >
        <DialogContent closeLabel="Close recruitment details">
          {activeJob ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">{activeJob.department}</Badge>
                  <EligibilityBadge state={activeJob.eligibility} />
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {activeJob.adNumber}
                  </span>
                </div>
                <DialogTitle className="pt-1">
                  {locale === "gu" ? activeJob.titleGu : activeJob.title}
                </DialogTitle>
                <DialogDescription>{activeJob.authority}</DialogDescription>
              </DialogHeader>
              <DialogBody className="flex flex-col gap-4 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-md border border-border bg-background p-3.5">
                  <div>
                    <span className="block text-xs text-muted-foreground">
                      Vacancies
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {activeJob.vacancies}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-muted-foreground">Pay</span>
                    <span className="font-mono font-medium tabular-nums">
                      {activeJob.salary}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-muted-foreground">
                      Application Deadline
                    </span>
                    <span className="font-mono text-xs font-medium tabular-nums">
                      {activeJob.lastDate}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-muted-foreground">
                      Fee Deadline
                    </span>
                    <span className="font-mono text-xs font-medium tabular-nums">
                      {activeJob.feeDate}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-xs text-muted-foreground">
                      Exam Date
                    </span>
                    <span className="font-mono text-xs font-medium tabular-nums">
                      {activeJob.examDate}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Qualification &amp; Informational Eligibility Note
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {locale === "gu"
                      ? activeJob.qualificationGu
                      : activeJob.qualification}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {locale === "gu"
                      ? activeJob.eligibilityReasonGu
                      : activeJob.eligibilityReason}
                  </p>
                </div>
              </DialogBody>
              <DialogFooter className="justify-between">
                <a
                  href={activeJob.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brass-text hover:underline"
                >
                  <span>Official Portal</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
                <DialogClose render={<Button variant="outline">Close</Button>} />
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
