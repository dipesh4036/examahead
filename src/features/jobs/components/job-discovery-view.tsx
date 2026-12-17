"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Filter,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { JobFiltersPanel } from "@/features/jobs/components/job-filters";
import { JobListingCard } from "@/features/jobs/components/job-listing-card";
import { useJobFilters } from "@/features/jobs/hooks/use-job-filters";
import {
  JOBS_PAGE_SIZE,
  type JobSort,
  type JobTab,
} from "@/features/jobs/query";
import type { Recruitment } from "@/features/jobs/types";

const JOB_TABS: { value: JobTab; label: string; labelGu: string }[] = [
  { value: "all", label: "All Jobs", labelGu: "બધી ભરતી" },
  { value: "eligible", label: "Eligible for Me", labelGu: "મારા માટે પાત્ર" },
  { value: "closing_soon", label: "Closing Soon", labelGu: "ટૂંક સમયમાં બંધ" },
  { value: "upcoming", label: "Upcoming", labelGu: "આગામી" },
  { value: "closed", label: "Closed", labelGu: "બંધ" },
];

interface JobDiscoveryViewProps {
  initialJobs?: Recruitment[];
  serverTotal?: number;
  serverPage?: number;
  serverPageSize?: number;
  serverTotalPages?: number;
  requiresAuthForFilter?: "saved" | "eligibility" | null;
  truncatedEvaluation?: boolean;
  isAuthenticated?: boolean;
}

export function JobDiscoveryView({
  initialJobs = [],
  serverTotal,
  serverPage = 1,
  serverPageSize = JOBS_PAGE_SIZE,
  serverTotalPages,
  requiresAuthForFilter = null,
  truncatedEvaluation = false,
  isAuthenticated = false,
}: JobDiscoveryViewProps) {
  const { locale, bookmarkedIds, toggleBookmark } = useDashboard();
  const { filters, updateFilters, resetFilters, hasActiveFilters } =
    useJobFilters();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [desktopFiltersOpen, setDesktopFiltersOpen] = React.useState(false);
  const [searchState, setSearchState] = React.useState({
    value: filters.q,
    syncedFrom: filters.q,
  });
  const searchDraft =
    filters.q !== searchState.syncedFrom ? filters.q : searchState.value;

  React.useEffect(() => {
    if (searchDraft === filters.q) return;
    const timer = window.setTimeout(() => {
      updateFilters({ q: searchDraft.trim() }, { replace: true });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchDraft, filters.q, updateFilters]);

  const total = serverTotal ?? initialJobs.length;
  const totalPages =
    serverTotalPages ?? Math.max(1, Math.ceil(total / serverPageSize));
  const currentPage = Math.min(Math.max(1, serverPage), totalPages);

  const currentUrl = React.useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  const handleBookmarkClick = (jobId: string) => {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(currentUrl)}`);
      return;
    }
    toggleBookmark(jobId);
  };

  const activeChips: { key: string; label: string; onClear: () => void }[] = [];
  if (filters.q) {
    activeChips.push({
      key: "q",
      label: `Search: "${filters.q}"`,
      onClear: () => {
        setSearchState({ value: "", syncedFrom: filters.q });
        updateFilters({ q: "" });
      },
    });
  }
  if (filters.authority !== "all") {
    activeChips.push({
      key: "authority",
      label: `Authority: ${filters.authority}`,
      onClear: () => updateFilters({ authority: "all" }),
    });
  }
  if (filters.qualification !== "all") {
    activeChips.push({
      key: "qual",
      label: `Qualification: ${filters.qualification}`,
      onClear: () => updateFilters({ qualification: "all" }),
    });
  }
  if (filters.department !== "all") {
    activeChips.push({
      key: "dept",
      label: `Dept: ${filters.department}`,
      onClear: () => updateFilters({ department: "all" }),
    });
  }
  if (filters.jobClass !== "all") {
    activeChips.push({
      key: "class",
      label: `Class ${filters.jobClass}`,
      onClear: () => updateFilters({ jobClass: "all" }),
    });
  }
  if (filters.employmentType !== "all") {
    activeChips.push({
      key: "emp",
      label: `Type: ${filters.employmentType}`,
      onClear: () => updateFilters({ employmentType: "all" }),
    });
  }
  if (filters.salaryBand !== "all") {
    activeChips.push({
      key: "salary",
      label: `Salary: ${filters.salaryBand.replace("_", " ")}`,
      onClear: () => updateFilters({ salaryBand: "all" }),
    });
  }
  if (filters.experience !== "all") {
    activeChips.push({
      key: "exp",
      label: `Experience: ${filters.experience}`,
      onClear: () => updateFilters({ experience: "all" }),
    });
  }
  if (filters.eligibility !== "all") {
    activeChips.push({
      key: "eligibility",
      label: `Eligibility: ${filters.eligibility.replace("_", " ")}`,
      onClear: () => updateFilters({ eligibility: "all" }),
    });
  }
  if (filters.deadlineWindow !== "all") {
    activeChips.push({
      key: "deadline",
      label: `Deadline: ${filters.deadlineWindow.replace("_", " ")}`,
      onClear: () => updateFilters({ deadlineWindow: "all" }),
    });
  }
  if (filters.savedOnly) {
    activeChips.push({
      key: "saved",
      label: "Saved only",
      onClear: () => updateFilters({ savedOnly: false }),
    });
  }

  const advancedFilterCount = activeChips.filter((c) => c.key !== "q").length;
  const startItem = total === 0 ? 0 : (currentPage - 1) * serverPageSize + 1;
  const endItem = Math.min(total, currentPage * serverPageSize);

  return (
    <PageContainer lang={locale} className="flex flex-col gap-2.5 sm:gap-4">
      <PageHeader
        className="border-b-0 pb-0 [&>div>p]:hidden sm:[&>div>p]:block"
        title={locale === "gu" ? "ભરતી શોધો" : "Discover jobs"}
        description={
          locale === "gu"
            ? "GPSC, GSSSB, GPSSB અને રાજ્ય બોર્ડની સત્તાવાર ભરતી જાહેરાતો."
            : "Official Gujarat government recruitments across GPSC, GSSSB, GPSSB, and state boards."
        }
        actions={
          !isAuthenticated ? (
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(currentUrl)}`}
              className="hidden text-xs font-medium text-link hover:underline sm:inline-flex"
            >
              {locale === "gu"
                ? "પાત્રતા ચકાસવા સાઇન ઇન કરો"
                : "Sign in for personal eligibility"}
            </Link>
          ) : null
        }
      />

      {/* Cohesive Toolbar */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchDraft}
              onChange={(e) =>
                setSearchState({
                  value: e.target.value,
                  syncedFrom: filters.q,
                })
              }
              placeholder={
                locale === "gu"
                  ? "પદ, બોર્ડ, જાહેરાત ક્રમાંક અથવા લાયકાત શોધો..."
                  : "Search by job title, authority, advt. no., qualification, or department..."
              }
              aria-label="Search recruitments"
              className="h-10 pl-9 pr-9"
            />
            {searchDraft ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchState({ value: "", syncedFrom: filters.q });
                  updateFilters({ q: "" });
                }}
                className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile Filter Drawer */}
            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 gap-1.5 px-3 lg:hidden"
                  />
                }
              >
                <Filter className="size-4" aria-hidden="true" />
                <span>{locale === "gu" ? "ફિલ્ટર" : "Filters"}</span>
                {advancedFilterCount > 0 ? (
                  <Badge variant="neutral">{advancedFilterCount}</Badge>
                ) : null}
              </SheetTrigger>
              <SheetContent side="right">
                <SheetHeader>
                  <SheetTitle>Filter recruitments</SheetTitle>
                  <SheetDescription>
                    Narrow down results by authority, qualification, class, and deadline.
                  </SheetDescription>
                </SheetHeader>
                <SheetBody>
                  <JobFiltersPanel
                    filters={filters}
                    onUpdate={(patch) => updateFilters(patch)}
                  />
                </SheetBody>
                <SheetFooter>
                  <SheetClose render={<Button variant="default" className="w-full" />}>
                    Show {total} results
                  </SheetClose>
                </SheetFooter>
              </SheetContent>
            </Sheet>

            {/* Desktop Filter Drawer Toggle */}
            <Button
              type="button"
              variant="outline"
              size="default"
              className="hidden gap-1.5 lg:inline-flex"
              aria-expanded={desktopFiltersOpen}
              onClick={() => setDesktopFiltersOpen((prev) => !prev)}
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              <span>{locale === "gu" ? "ફિલ્ટર" : "Filters"}</span>
              {advancedFilterCount > 0 ? (
                <Badge variant="neutral">{advancedFilterCount}</Badge>
              ) : null}
            </Button>

            <div className="flex-1 sm:w-44 sm:flex-initial">
              <Select
                value={filters.sort}
                onValueChange={(v) => updateFilters({ sort: v as JobSort })}
              >
                <SelectTrigger
                  aria-label="Sort recruitments"
                  className="min-h-11 sm:min-h-9 sm:h-9"
                >
                  <SelectValue>
                    {filters.sort === "closing_soon"
                      ? "Closing soon"
                      : filters.sort === "highest_salary"
                        ? "Highest salary"
                        : filters.sort === "most_vacancies"
                          ? "Most vacancies"
                          : filters.sort === "eligibility"
                            ? "Eligibility match"
                            : "Latest first"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">Latest first</SelectItem>
                  <SelectItem value="closing_soon">Closing soon</SelectItem>
                  <SelectItem value="highest_salary">Highest salary</SelectItem>
                  <SelectItem value="most_vacancies">Most vacancies</SelectItem>
                  <SelectItem value="eligibility">Eligibility match</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div
              className="hidden items-center rounded-md border border-border bg-secondary p-0.5 sm:flex"
              role="group"
              aria-label="View layout"
            >
              <button
                type="button"
                aria-label="List view"
                aria-pressed={filters.view === "list"}
                onClick={() => updateFilters({ view: "list" })}
                className={cn(
                  "rounded-sm p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  filters.view === "list"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={filters.view === "grid"}
                onClick={() => updateFilters({ view: "grid" })}
                className={cn(
                  "rounded-sm p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  filters.view === "grid"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Status Tabs with Horizontal Scroll & Overflow Affordance */}
        <div className="relative">
          <Tabs
            value={filters.tab}
            onValueChange={(v) => updateFilters({ tab: v as JobTab })}
          >
            <TabsList className="w-full justify-start overflow-x-auto pr-8">
              {JOB_TABS.map((t) => (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="min-h-11 shrink-0 sm:min-h-8"
                >
                  {locale === "gu" ? t.labelGu : t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent sm:hidden"
          />
        </div>

        {/* Active Filter Chips */}
        {activeChips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-sm border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>{chip.label}</span>
                <X className="size-3" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="px-2 py-1 text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              Reset all
            </button>
          </div>
        ) : null}
      </div>

      {/* Main Layout */}
      <div className="grid gap-5 lg:grid-cols-12">
        {desktopFiltersOpen ? (
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-20 rounded-lg border border-border bg-card p-4">
              <JobFiltersPanel
                filters={filters}
                onUpdate={(patch) => updateFilters(patch)}
              />
            </div>
          </aside>
        ) : null}

        <div
          className={cn(
            "flex flex-col gap-3",
            desktopFiltersOpen ? "lg:col-span-9" : "lg:col-span-12",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <p className="font-mono tabular-nums">
              {total === 0
                ? "0 recruitments found"
                : `Showing ${startItem}–${endItem} of ${total} recruitments`}
            </p>
            {truncatedEvaluation ? (
              <span className="text-warning-foreground">
                Showing top 500 matching records; refine filters to narrow further.
              </span>
            ) : null}
          </div>

          {requiresAuthForFilter ? (
            <EmptyState
              title={
                requiresAuthForFilter === "saved"
                  ? "Sign in to view saved recruitments"
                  : "Sign in to check personal eligibility"
              }
              description={
                requiresAuthForFilter === "saved"
                  ? "Saved recruitments are tied to your account across devices."
                  : "Eligibility matching compares each recruitment against your saved candidate profile."
              }
              actionLabel="Sign in with Google"
              onAction={() =>
                router.push(`/login?callbackUrl=${encodeURIComponent(currentUrl)}`)
              }
            />
          ) : initialJobs.length === 0 ? (
            <EmptyState
              title="No matching recruitments"
              description="No recruitments match the selected filters. Try clearing one or more criteria."
              actionLabel={hasActiveFilters ? "Reset all filters" : undefined}
              onAction={hasActiveFilters ? resetFilters : undefined}
            />
          ) : (
            <div
              className={cn(
                "grid gap-3",
                filters.view === "grid"
                  ? "sm:grid-cols-2 xl:grid-cols-3"
                  : "grid-cols-1",
              )}
            >
              {initialJobs.map((job) => (
                <JobListingCard
                  key={job.id}
                  job={job}
                  locale={locale}
                  view={filters.view}
                  bookmarked={bookmarkedIds.includes(job.id)}
                  isAuthenticated={isAuthenticated}
                  onToggleBookmark={() => handleBookmarkClick(job.id)}
                />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <div className="mt-2 border-t border-border pt-4">
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={(p) => updateFilters({ page: p })}
              />
            </div>
          ) : null}
        </div>
      </div>
    </PageContainer>
  );
}
