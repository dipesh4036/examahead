"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bell, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/reui/badge";
import { EmptyState } from "@/components/shared/state-panels";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { UpdateCategory, UpdateItem } from "@/features/dashboard/types";

const UPDATE_TABS: { value: UpdateCategory; label: string; labelGu: string }[] = [
  { value: "all", label: "All", labelGu: "બધા" },
  { value: "new_recruitment", label: "New", labelGu: "નવી" },
  { value: "admit_card", label: "Admit Cards", labelGu: "કોલ લેટર" },
  { value: "result", label: "Results", labelGu: "પરિણામ" },
  { value: "answer_key", label: "Answer Keys", labelGu: "આન્સર કી" },
  { value: "corrigendum", label: "Corrigendum", labelGu: "સુધારા" },
  { value: "exam_schedule", label: "Schedule", labelGu: "કાર્યક્રમ" },
  { value: "doc_verification", label: "Docs", labelGu: "ડોક્યુમેન્ટ" },
];

export function LatestUpdates({
  updates = [],
}: {
  updates?: UpdateItem[];
}) {
  const { locale, readUpdateIds } = useDashboard();
  const [tab, setTab] = React.useState<UpdateCategory>("all");

  const items =
    tab === "all" ? updates : updates.filter((u) => u.category === tab);

  return (
    <section
      id="latest-updates"
      aria-labelledby="updates-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="updates-heading" className="text-base font-semibold text-foreground">
            {locale === "gu" ? "તાજા પરીક્ષા અપડેટ્સ" : "Latest Updates"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "સત્તાવાર નોટિસ, કોલ લેટર, પરિણામ અને આન્સર કી"
              : "Official recruitments, admit cards, results, answer keys, and schedules"}
          </p>
        </div>
        <Link
          href="/updates"
          className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-link hover:underline"
        >
          <span>{locale === "gu" ? "બધા જુઓ" : "All updates"}</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <Tabs
        value={tab}
        onValueChange={(val) => setTab(val as UpdateCategory)}
      >
        <TabsList aria-label="Update categories" className="max-w-full overflow-x-auto">
          {UPDATE_TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {locale === "gu" ? t.labelGu : t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={tab} className="pt-2">
          {items.length === 0 ? (
            <EmptyState
              title={
                locale === "gu"
                  ? "આ કેટેગરીમાં કોઈ અપડેટ નથી"
                  : "No updates in this category"
              }
              description={
                locale === "gu"
                  ? "અન્ય કેટેગરી પસંદ કરો અથવા બધા અપડેટ્સ જુઓ."
                  : "Switch tabs or view the full Updates feed."
              }
              className="border-0 p-3"
            />
          ) : (
            <div className="flex flex-col divide-y divide-border-subtle">
              {items.slice(0, 8).map((item) => {
                const isRead = readUpdateIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex flex-col justify-between gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center",
                      isRead && "opacity-75"
                    )}
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="info">
                          <Bell aria-hidden="true" />
                          <span>
                            {locale === "gu" ? item.typeLabelGu : item.typeLabel}
                          </span>
                        </Badge>
                        <span className="text-xs font-medium text-muted-foreground">
                          {item.authority}
                        </span>
                        {item.adNumber ? (
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            {item.adNumber}
                          </span>
                        ) : null}
                      </div>
                      <Link
                        href={`/updates/${item.slug}`}
                        className="text-sm font-medium text-foreground hover:text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {locale === "gu" ? item.titleGu : item.title}
                      </Link>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {item.publishedTime}
                      </span>
                      {item.officialUrl ? (
                        <a
                          href={item.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-link hover:underline"
                        >
                          <span>{locale === "gu" ? "સત્તાવાર PDF" : "Official PDF"}</span>
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </section>
  );
}
