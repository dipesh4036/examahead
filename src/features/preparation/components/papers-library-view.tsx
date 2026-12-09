"use client";

import * as React from "react";
import { Bookmark, ExternalLink, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { QuestionPaper } from "@/features/preparation/types";

export function PapersLibraryView({
  initialPapers = [],
}: {
  initialPapers?: QuestionPaper[];
}) {
  const { locale, savedResourceIds, toggleSavedResource, recordRecentResource } =
    useDashboard();
  const [query, setQuery] = React.useState("");
  const [authority, setAuthority] = React.useState("all");
  const [year, setYear] = React.useState("all");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialPapers.filter((pap) => {
      if (authority !== "all" && pap.authorityShort !== authority) return false;
      if (year !== "all" && String(pap.year) !== year) return false;
      if (q) {
        const hay = [
          pap.examName,
          pap.examNameGu,
          pap.subject,
          pap.stage,
          pap.authorityShort,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => b.year - a.year);
  }, [initialPapers, authority, query, year]);

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={
          locale === "gu"
            ? "અગાઉના પ્રશ્નપત્રો પુસ્તકાલય"
            : "Previous Question Papers"
        }
        description={
          locale === "gu"
            ? "પરીક્ષા, વર્ષ, વિષય અને આન્સર કી મુજબ સત્તાવાર પ્રશ્નપત્રો શોધો."
            : "Searchable archive of official Gujarat board question paper portals and answer keys (Mock index)."
        }
      />

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by exam name, subject, or stage..."
            aria-label="Search question papers"
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <Select
              value={authority}
              onValueChange={(val) => setAuthority(val ?? "all")}
            >
              <SelectTrigger aria-label="Filter by authority">
                <SelectValue>
                  {authority === "all" ? "All boards" : authority}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All boards</SelectItem>
                <SelectItem value="GPSC">GPSC</SelectItem>
                <SelectItem value="GSSSB">GSSSB</SelectItem>
                <SelectItem value="GPSSB">GPSSB</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-32">
            <Select value={year} onValueChange={(val) => setYear(val ?? "all")}>
              <SelectTrigger aria-label="Filter by year">
                <SelectValue>
                  {year === "all" ? "All years" : year}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All years</SelectItem>
                <SelectItem value="2025">2025</SelectItem>
                <SelectItem value="2024">2024</SelectItem>
                <SelectItem value="2023">2023</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No question papers match your filters"
          description="Try clearing the search query, authority, or year filter."
          actionLabel="Reset filters"
          onAction={() => {
            setQuery("");
            setAuthority("all");
            setYear("all");
          }}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Exam</TableHead>
              <TableHead>Board</TableHead>
              <TableHead>Year</TableHead>
              <TableHead>Subject &amp; Stage</TableHead>
              <TableHead>Answer Key</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((pap) => {
              const isSaved = savedResourceIds.includes(pap.id);
              return (
                <TableRow key={pap.id}>
                  <TableCell className="font-medium">
                    {locale === "gu" ? pap.examNameGu : pap.examName}
                  </TableCell>
                  <TableCell>
                    <Badge variant="neutral">{pap.authorityShort}</Badge>
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {pap.year}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {pap.subject} · {pap.stage}
                  </TableCell>
                  <TableCell>
                    {pap.answerKeyUrl ? (
                      <a
                        href={pap.answerKeyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-success-foreground hover:underline"
                      >
                        <span>Available</span>
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Not published
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <a
                        href={pap.officialPaperUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordRecentResource(pap.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brass-text hover:underline"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-pressed={isSaved}
                        aria-label={isSaved ? "Remove bookmark" : "Bookmark paper"}
                        onClick={() => toggleSavedResource(pap.id)}
                      >
                        <Bookmark
                          className={cn(
                            "size-3.5",
                            isSaved && "fill-primary text-primary"
                          )}
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </PageContainer>
  );
}
