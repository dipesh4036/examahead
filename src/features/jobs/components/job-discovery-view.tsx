"use client";

import * as React from "react";
import {
  Filter,
  LayoutGrid,
  List,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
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
import type { Recruitment } from "@/features/jobs/types";
import { useJobFilters } from "@/features/jobs/hooks/use-job-filters";
import {
  filterAndSortJobs,
  type JobSort,
  type JobTab,
} from "@/features/jobs/utils/filter-jobs";

const PAGE_SIZE = 12;

const JOB_TABS: { value: JobTab; label: string; labelGu: string }[] = [
  { value: "all", label: "All Jobs", labelGu: "બધી ભરતી" },
  { value: "eligible", label: "Eligible for Me", labelGu: "મારા માટે પાત્ર" },
  { value: "closing_soon", label: "Closing Soon", labelGu: "ટૂંક સમયમાં બંધ" },
  { value: "upcoming", label: "Upcoming", labelGu: "આગામી" },
  { value: "closed", label: "Closed", labelGu: "બંધ" },
];

export function JobDiscoveryView({
  initialJobs = [],
  serverTotal,
}: {
  initialJobs?: Recruitment[];
  serverTotal?: number;
}) {
  const { locale, bookmarkedIds, toggleBookmark } = useDashboard();
  const { filters, updateFilters, resetFilters, hasActiveFilters } =
    useJobFilters();
  const [desktopFiltersOpen, setDesktopFiltersOpen] = React.useState(true);

  const filteredJobs = React.useMemo(
    () => filterAndSortJobs(initialJobs, filters, bookmarkedIds),
    [initialJobs, filters, bookmarkedIds]
  );

  const effectiveTotal = serverTotal ?? filteredJobs.length;
  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));
  const currentPage = Math.min(filters.page, totalPages);
  const paginatedJobs = filteredJobs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  void effectiveTotal;

  const activeChips: { key: string; label: string; onClear: () => void }[] = [];
  if (filters.q) {
    activeChips.push({
      key: "q",
      label: `Search: "${filters.q}"`,
      onClear: () => updateFilters({ q: "" }),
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

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "ગુજરાત સરકારી ભરતીઓ" : "Discover Recruitment"}
        description={
          locale === "gu"
            ? "જાહેરાત ક્રમાંક, લાયકાત, પગાર અને અંતિમ તારીખ મુજબ ભરતી શોધો (મોક ડેટા)."
            : "Search and filter Gujarat government notifications by authority, eligibility, qualification, and deadlines."
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDesktopFiltersOpen((o) => !o)}
            className="hidden lg:inline-flex"
          >
            {desktopFiltersOpen ? (
              <PanelLeftClose className="size-4" aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            )}
            <span>{desktopFiltersOpen ? "Hide filters" : "Show filters"}</span>
          </Button>
        }
      />

      {/* Search + Sort + View Controls */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={filters.q}
              onChange={(e) => updateFilters({ q: e.target.value })}
              placeholder={
                locale === "gu"
                  ? "પદ, બોર્ડ, જાહેરાત ક્રમાંક અથવા લાયકાતથી શોધો..."
                  : "Search by job title, authority, advt. no., qualification, or department..."
              }
              aria-label="Search recruitment"
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile Filter Drawer */}
            <Sheet>
              <SheetTrigger
                render={
                  <Button variant="outline" size="default" className="lg:hidden">
                    <Filter className="size-4" aria-hidden="true" />
                    <span>Filters</span>
                  </Button>
                }
              />
              <SheetContent side="right" closeLabel="Close job filters">
                <SheetHeader>
                  <SheetTitle>Filter Recruitment</SheetTitle>
                  <SheetDescription>
                    Filters synchronize with the page URL.
                  </SheetDescription>
                </SheetHeader>
                <SheetBody>
                  <JobFiltersPanel filters={filters} onUpdate={updateFilters} />
                </SheetBody>
                <SheetFooter className="justify-between">
                  <Button type="button" variant="outline" onClick={resetFilters}>
                    Reset all
                  </Button>
                  <SheetClose render={<Button variant="default">Done</Button>} />
                </SheetFooter>
              </SheetContent>
            </Sheet>

            <div className="w-44">
              <Select
                value={filters.sort}
                onValueChange={(val) =>
                  updateFilters({ sort: (val ?? "latest") as JobSort })
                }
              >
                <SelectTrigger aria-label="Sort recruitment">
                  <SelectValue>
                    {filters.sort === "latest"
                      ? "Latest first"
                      : filters.sort === "closing_soon"
                        ? "Closing soon"
                        : filters.sort === "highest_salary"
                          ? "Highest salary"
                          : filters.sort === "most_vacancies"
                            ? "Most vacancies"
                            : "Eligibility match"}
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

            <div className="inline-flex rounded-md border border-border bg-secondary p-0.5">
              <Button
                type="button"
                size="icon-sm"
                variant={filters.view === "list" ? "default" : "ghost"}
                onClick={() => updateFilters({ view: "list" })}
                aria-label="List view"
                aria-pressed={filters.view === "list"}
              >
                <List className="size-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant={filters.view === "grid" ? "default" : "ghost"}
                onClick={() => updateFilters({ view: "grid" })}
                aria-label="Grid view"
                aria-pressed={filters.view === "grid"}
              >
                <LayoutGrid className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>

        <Tabs
          value={filters.tab}
          onValueChange={(val) => updateFilters({ tab: val as JobTab })}
        >
          <TabsList aria-label="Recruitment categories">
            {JOB_TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {locale === "gu" ? t.labelGu : t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Main Layout: Collapsible Desktop Filter Rail + Results */}
      <div className="grid gap-6 lg:grid-cols-12">
        {desktopFiltersOpen ? (
          <aside
            aria-label="Advanced filters"
            className="hidden lg:col-span-3 lg:block"
          >
            <div className="sticky top-22 rounded-lg border border-border bg-card p-4">
              <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
                <h2 className="text-sm font-semibold text-foreground">Filters</h2>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-medium text-brass-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                  >
                    Reset
                  </button>
                ) : null}
              </div>
              <JobFiltersPanel filters={filters} onUpdate={updateFilters} />
            </div>
          </aside>
        ) : null}

        <div
          className={
            desktopFiltersOpen ? "flex flex-col gap-4 lg:col-span-9" : "flex flex-col gap-4 lg:col-span-12"
          }
        >
          {/* Result count & active filter chips */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
              {paginatedJobs.length === 0
                ? "Showing 0 recruitments"
                : `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${(currentPage - 1) * PAGE_SIZE + paginatedJobs.length} of ${filteredJobs.length} recruitment${filteredJobs.length === 1 ? "" : "s"}`}
            </p>
            {hasActiveFilters ? (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                Clear all filters
              </Button>
            ) : null}
          </div>

          {activeChips.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onClear}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{chip.label}</span>
                  <X className="size-3 text-muted-foreground" aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}

          {paginatedJobs.length === 0 ? (
            <EmptyState
              title="No matching recruitment found"
              description="Try adjusting your search query or clearing one of the active filters."
              actionLabel="Reset all filters"
              onAction={resetFilters}
            />
          ) : (
            <div
              className={
                filters.view === "grid"
                  ? "grid gap-4 md:grid-cols-2"
                  : "flex flex-col gap-4"
              }
            >
              {paginatedJobs.map((job) => (
                <JobListingCard
                  key={job.id}
                  job={job}
                  locale={locale}
                  view={filters.view}
                  bookmarked={bookmarkedIds.includes(job.id)}
                  onToggleBookmark={() => toggleBookmark(job.id)}
                />
              ))}
            </div>
          )}

          {filteredJobs.length > PAGE_SIZE ? (
            <div className="border-t border-border-subtle pt-4">
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={(nextPage) => updateFilters({ page: nextPage })}
              />
            </div>
          ) : null}

          <div className="flex items-center justify-between rounded-md border border-dashed border-border px-4 py-2.5 text-xs text-muted-foreground">
            <span>
              Synced from official Gujarat recruitment portals. Official applications always happen on government portals.
            </span>
            <Badge variant="outline">v0.4 Mock</Badge>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
