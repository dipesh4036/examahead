"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EligibilityState } from "@/components/shared/status-badges";
import type {
  DeadlineWindow,
  JobFilterState,
  SalaryBand,
} from "@/features/jobs/utils/filter-jobs";

interface JobFiltersPanelProps {
  filters: JobFilterState;
  onUpdate: (patch: Partial<JobFilterState>) => void;
}

export function JobFiltersPanel({ filters, onUpdate }: JobFiltersPanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-foreground">
          Recruiting authority
        </label>
        <Select
          value={filters.authority}
          onValueChange={(val) => onUpdate({ authority: val ?? "all" })}
        >
          <SelectTrigger aria-label="Recruiting authority">
            <SelectValue>
              {filters.authority === "all" ? "All authorities" : filters.authority}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All authorities</SelectItem>
            <SelectItem value="GPSC">GPSC</SelectItem>
            <SelectItem value="GSSSB">GSSSB</SelectItem>
            <SelectItem value="GPSSB">GPSSB</SelectItem>
            <SelectItem value="GHC">High Court of Gujarat</SelectItem>
            <SelectItem value="GPRB">Gujarat Police (GPRB)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-foreground">
          Qualification
        </label>
        <Select
          value={filters.qualification}
          onValueChange={(val) => onUpdate({ qualification: val ?? "all" })}
        >
          <SelectTrigger aria-label="Qualification">
            <SelectValue>
              {filters.qualification === "all"
                ? "All qualifications"
                : filters.qualification === "12th"
                  ? "12th Pass (HSC)"
                  : filters.qualification === "graduate"
                    ? "Any Graduate"
                    : "Engineering"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All qualifications</SelectItem>
            <SelectItem value="12th">12th Pass (HSC)</SelectItem>
            <SelectItem value="graduate">Any Graduate</SelectItem>
            <SelectItem value="engineering">Engineering (B.E./B.Tech)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-foreground">Department</label>
        <Select
          value={filters.department}
          onValueChange={(val) => onUpdate({ department: val ?? "all" })}
        >
          <SelectTrigger aria-label="Department">
            <SelectValue>
              {filters.department === "all" ? "All departments" : filters.department}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All departments</SelectItem>
            <SelectItem value="General Administration">General Administration</SelectItem>
            <SelectItem value="Finance">Finance / State Tax</SelectItem>
            <SelectItem value="Panchayat">Panchayat &amp; Rural</SelectItem>
            <SelectItem value="High Court">High Court</SelectItem>
            <SelectItem value="Home">Home / Police</SelectItem>
            <SelectItem value="Narmada">Water Resources</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-foreground">Class</label>
          <Select
            value={filters.jobClass}
            onValueChange={(val) => onUpdate({ jobClass: val ?? "all" })}
          >
            <SelectTrigger aria-label="Job class">
              <SelectValue>
                {filters.jobClass === "all" ? "All" : `Class ${filters.jobClass}`}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="1">Class 1</SelectItem>
              <SelectItem value="2">Class 2</SelectItem>
              <SelectItem value="3">Class 3</SelectItem>
              <SelectItem value="4">Class 4</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-foreground">Type</label>
          <Select
            value={filters.employmentType}
            onValueChange={(val) => onUpdate({ employmentType: val ?? "all" })}
          >
            <SelectTrigger aria-label="Employment type">
              <SelectValue>
                {filters.employmentType === "all"
                  ? "All"
                  : filters.employmentType === "permanent"
                    ? "Permanent"
                    : "Contractual"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="permanent">Permanent</SelectItem>
              <SelectItem value="contractual">Contractual</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-foreground">Salary band</label>
        <Select
          value={filters.salaryBand}
          onValueChange={(val) =>
            onUpdate({ salaryBand: (val ?? "all") as SalaryBand })
          }
        >
          <SelectTrigger aria-label="Salary band">
            <SelectValue>
              {filters.salaryBand === "all"
                ? "Any salary"
                : filters.salaryBand === "under_30k"
                  ? "Under ₹30,000 / mo"
                  : filters.salaryBand === "30k_50k"
                    ? "₹30,000 – ₹50,000"
                    : "₹50,000+ / mo"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any salary</SelectItem>
            <SelectItem value="under_30k">Under ₹30,000 / mo</SelectItem>
            <SelectItem value="30k_50k">₹30,000 – ₹50,000 / mo</SelectItem>
            <SelectItem value="50k_plus">₹50,000+ / mo</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-foreground">Experience</label>
        <Select
          value={filters.experience}
          onValueChange={(val) =>
            onUpdate({
              experience: (val ?? "all") as "all" | "fresher" | "experienced",
            })
          }
        >
          <SelectTrigger aria-label="Experience">
            <SelectValue>
              {filters.experience === "all"
                ? "Any"
                : filters.experience === "fresher"
                  ? "No experience"
                  : "Experienced"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any</SelectItem>
            <SelectItem value="fresher">No experience required</SelectItem>
            <SelectItem value="experienced">Experience required</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-foreground">
          Eligibility status
        </label>
        <Select
          value={filters.eligibility}
          onValueChange={(val) =>
            onUpdate({
              eligibility: (val ?? "all") as EligibilityState | "all",
            })
          }
        >
          <SelectTrigger aria-label="Eligibility status">
            <SelectValue>
              {filters.eligibility === "all"
                ? "All statuses"
                : filters.eligibility === "eligible"
                  ? "Eligible"
                  : filters.eligibility === "needs_verification"
                    ? "Needs verification"
                    : "Not eligible"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="eligible">Eligible</SelectItem>
            <SelectItem value="needs_verification">Needs verification</SelectItem>
            <SelectItem value="not_eligible">Not eligible</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-foreground">
          Application deadline
        </label>
        <Select
          value={filters.deadlineWindow}
          onValueChange={(val) =>
            onUpdate({
              deadlineWindow: (val ?? "all") as DeadlineWindow,
            })
          }
        >
          <SelectTrigger aria-label="Application deadline">
            <SelectValue>
              {filters.deadlineWindow === "all"
                ? "Any deadline"
                : filters.deadlineWindow === "7_days"
                  ? "Within 7 days"
                  : "Within 30 days"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any deadline</SelectItem>
            <SelectItem value="7_days">Within 7 days</SelectItem>
            <SelectItem value="30_days">Within 30 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border-t border-border-subtle pt-3">
        <Checkbox
          label="Saved jobs only"
          checked={filters.savedOnly}
          onCheckedChange={(checked) => onUpdate({ savedOnly: Boolean(checked) })}
        />
      </div>
    </div>
  );
}
