"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, Info, MailOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import { NOTIFICATION_CATEGORY_META } from "@/features/workspace/data/mock-workspace";
import type { NotificationCategory } from "@/features/workspace/types";

const CATEGORIES = Object.keys(NOTIFICATION_CATEGORY_META) as NotificationCategory[];

export function NotificationsView() {
  const {
    locale,
    notifications,
    toggleNotificationRead,
    markAllNotificationsRead,
    notificationPrefs,
    updateNotificationPrefs,
  } = useDashboard();

  const [category, setCategory] = React.useState<NotificationCategory | "all">("all");

  const filtered = notifications.filter(
    (n) => category === "all" || n.category === category
  );
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "સૂચનાઓ" : "Notifications"}
        description="Synchronized with the header notification bell. Local demonstration notifications only — no email or push delivery."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={unreadCount === 0}
            onClick={markAllNotificationsRead}
          >
            <Check className="size-4" aria-hidden="true" />
            <span>Mark all as read ({unreadCount})</span>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="flex items-center justify-between gap-3">
            <div className="w-60">
              <Select
                value={category}
                onValueChange={(val) =>
                  setCategory((val ?? "all") as NotificationCategory | "all")
                }
              >
                <SelectTrigger aria-label="Filter notifications by category">
                  <SelectValue>
                    {category === "all"
                      ? "All categories"
                      : NOTIFICATION_CATEGORY_META[category].label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {NOTIFICATION_CATEGORY_META[cat].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {filtered.length} notification{filtered.length === 1 ? "" : "s"}
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No notifications in this category"
              description="Switch back to All categories to view recent alerts."
              actionLabel="Show all"
              onAction={() => setCategory("all")}
            />
          ) : (
            <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
              {filtered.map((item) => {
                const meta = NOTIFICATION_CATEGORY_META[item.category];
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center",
                      item.unread && "bg-accent/30"
                    )}
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={item.unread ? "brass" : "neutral"}>
                          {locale === "gu" ? meta.labelGu : meta.label}
                        </Badge>
                        <span className="font-mono text-xs text-muted-foreground">
                          {item.timeAgo}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        {locale === "gu" ? item.titleGu : item.title}
                      </p>
                      {item.recruitmentSlug ? (
                        <Link
                          href={`/jobs/${item.recruitmentSlug}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          <span>View recruitment</span>
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </Link>
                      ) : null}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-pressed={!item.unread}
                      onClick={() => toggleNotificationRead(item.id)}
                    >
                      <MailOpen className="size-3.5" aria-hidden="true" />
                      <span>{item.unread ? "Mark read" : "Mark unread"}</span>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-4 h-fit">
          <h2 className="text-sm font-semibold text-foreground">
            Notification Preferences
          </h2>
          <p className="text-xs text-muted-foreground">
            Choose which alert types appear in your local workspace.
          </p>
          <div className="flex flex-col gap-1 border-t border-border-subtle pt-3">
            <Checkbox
              label="Application deadlines"
              checked={notificationPrefs.appDeadlines}
              onCheckedChange={(c) =>
                updateNotificationPrefs({ appDeadlines: Boolean(c) })
              }
            />
            <Checkbox
              label="Fee payment deadlines"
              checked={notificationPrefs.feeDeadlines}
              onCheckedChange={(c) =>
                updateNotificationPrefs({ feeDeadlines: Boolean(c) })
              }
            />
            <Checkbox
              label="Admit cards"
              checked={notificationPrefs.admitCards}
              onCheckedChange={(c) =>
                updateNotificationPrefs({ admitCards: Boolean(c) })
              }
            />
            <Checkbox
              label="Results"
              checked={notificationPrefs.results}
              onCheckedChange={(c) =>
                updateNotificationPrefs({ results: Boolean(c) })
              }
            />
            <Checkbox
              label="Corrigenda"
              checked={notificationPrefs.corrigenda}
              onCheckedChange={(c) =>
                updateNotificationPrefs({ corrigenda: Boolean(c) })
              }
            />
            <Checkbox
              label="Exam schedules"
              checked={notificationPrefs.examSchedules}
              onCheckedChange={(c) =>
                updateNotificationPrefs({ examSchedules: Boolean(c) })
              }
            />
          </div>
          <div className="flex items-start gap-2 rounded-md border border-dashed border-border p-2.5 text-[11px] text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>Demo preferences only; email/push channels are not active yet.</span>
          </div>
        </aside>
      </div>
    </PageContainer>
  );
}
