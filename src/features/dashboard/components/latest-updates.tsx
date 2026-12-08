"use client";

import * as React from "react";
import { Bell, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { MOCK_UPDATES } from "@/features/dashboard/data/mock-data";
import type { UpdateCategory } from "@/features/dashboard/types";

const UPDATE_TABS: { value: UpdateCategory; label: string; labelGu: string }[] = [
  { value: "all", label: "All Updates", labelGu: "બધા અપડેટ્સ" },
  { value: "admit_card", label: "Admit Cards", labelGu: "કોલ લેટર" },
  { value: "result", label: "Results", labelGu: "પરિણામ" },
  { value: "answer_key", label: "Answer Keys", labelGu: "આન્સર કી" },
  { value: "corrigendum", label: "Corrigendum", labelGu: "સુધારા" },
];

export function LatestUpdates() {
  const { locale } = useDashboard();
  const [tab, setTab] = React.useState<UpdateCategory>("all");

  const items =
    tab === "all"
      ? MOCK_UPDATES
      : MOCK_UPDATES.filter((u) => u.category === tab);

  return (
    <section
      id="latest-updates"
      aria-labelledby="updates-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="updates-heading" className="text-base font-semibold text-foreground">
            {locale === "gu" ? "તાજા પરીક્ષા અપડેટ્સ" : "Latest Updates"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {locale === "gu"
              ? "કોલ લેટર, પરિણામ, આન્સર કી અને સુધારા"
              : "Admit cards, results, answer keys, and official corrigenda"}
          </p>
        </div>
      </div>

      <Tabs
        value={tab}
        onValueChange={(val) => setTab(val as UpdateCategory)}
      >
        <TabsList aria-label="Update categories">
          {UPDATE_TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {locale === "gu" ? t.labelGu : t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={tab} className="pt-2">
          <div className="flex flex-col divide-y divide-border-subtle">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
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
                    <span className="text-xs text-muted-foreground">
                      {item.relatedExam}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {locale === "gu" ? item.titleGu : item.title}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {item.publishedTime}
                  </span>
                  <a
                    href="#recommended-jobs"
                    className="inline-flex items-center gap-1 text-xs font-medium text-brass-text hover:underline"
                  >
                    <span>Advt. {item.adNumber}</span>
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
