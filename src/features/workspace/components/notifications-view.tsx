"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  MailOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { EmptyState } from "@/components/shared/state-panels";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NOTIFICATION_CATEGORY_META } from "@/config/notifications";
import { useDashboard } from "@/features/dashboard/context/dashboard-context";
import type { NotificationCategory } from "@/features/workspace/types";

const CATEGORIES = Object.keys(NOTIFICATION_CATEGORY_META) as NotificationCategory[];
const PAGE_SIZE = 10;

export function NotificationsView() {
  const {
    locale,
    notifications,
    toggleNotificationRead,
    markAllNotificationsRead,
    notificationPrefs,
    updateNotificationPrefs,
  } = useDashboard();

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawCategory = searchParams.get("category") ?? "all";
  const category: NotificationCategory | "all" = CATEGORIES.includes(
    rawCategory as NotificationCategory
  )
    ? (rawCategory as NotificationCategory)
    : "all";
  const unreadOnly = searchParams.get("unread") === "true";
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

  const updateParams = React.useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === "all" || (key === "page" && value === "1") || (key === "unread" && value === "false")) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const filtered = React.useMemo(
    () =>
      notifications.filter((n) => {
        if (category !== "all" && n.category !== category) return false;
        if (unreadOnly && !n.unread) return false;
        return true;
      }),
    [category, notifications, unreadOnly]
  );

  const unreadCount = notifications.filter((n) => n.unread).length;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <PageContainer lang={locale} className="flex flex-col gap-6">
      <PageHeader
        title={locale === "gu" ? "સૂચનાઓ" : "Notifications"}
        description="Synchronized with your header alerts and saved to your account. In-app alerts only — email and push delivery are not enabled."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10 sm:min-h-8"
            disabled={unreadCount === 0}
            onClick={markAllNotificationsRead}
          >
            <Check className="size-4" aria-hidden="true" />
            <span>
              Mark all as read (<span className="font-mono tabular-nums">{unreadCount}</span>)
            </span>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-56">
                <Select
                  value={category}
                  onValueChange={(val) =>
                    updateParams({ category: val ?? "all", page: "1" })
                  }
                >
                  <SelectTrigger aria-label="Filter notifications by category" className="min-h-11 sm:min-h-10">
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
              <Checkbox
                label="Unread only"
                checked={unreadOnly}
                onCheckedChange={(c) =>
                  updateParams({ unread: c ? "true" : "false", page: "1" })
                }
              />
            </div>
            <span className="text-xs text-muted-foreground">
              <span className="font-mono tabular-nums">{filtered.length}</span>{" "}
              notification{filtered.length === 1 ? "" : "s"}
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title={
                notifications.length === 0
                  ? "No notifications yet"
                  : "No notifications match your filters"
              }
              description={
                notifications.length === 0
                  ? "Alerts for tracked exams, deadlines, admit cards, and corrigenda will appear here."
                  : "Clear category or unread filters to view all alerts."
              }
              actionLabel={notifications.length === 0 ? undefined : "Show all"}
              onAction={
                notifications.length === 0
                  ? undefined
                  : () => updateParams({ category: "all", unread: "false", page: "1" })
              }
            />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
                {paginated.map((item) => {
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
                          <Badge variant={item.unread ? "teal" : "neutral"}>
                            {locale === "gu" ? meta.labelGu : meta.label}
                          </Badge>
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            {item.timeAgo}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {locale === "gu" ? item.titleGu : item.title}
                        </p>
                        {item.recruitmentSlug ? (
                          <Link
                            href={`/jobs/${item.recruitmentSlug}`}
                            className="inline-flex w-fit items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                        className="min-h-11 self-start sm:min-h-8 sm:self-auto"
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

              {totalPages > 1 ? (
                <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                  <span>
                    Page <span className="font-mono tabular-nums">{safePage}</span> of{" "}
                    <span className="font-mono tabular-nums">{totalPages}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-10 sm:min-h-8"
                      disabled={safePage <= 1}
                      onClick={() => updateParams({ page: String(safePage - 1) })}
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                      <span>Previous</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-10 sm:min-h-8"
                      disabled={safePage >= totalPages}
                      onClick={() => updateParams({ page: String(safePage + 1) })}
                    >
                      <span>Next</span>
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <aside className="flex h-fit flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:col-span-4">
          <h2 className="text-sm font-semibold text-foreground">
            Notification Preferences
          </h2>
          <p className="text-xs text-muted-foreground">
            Choose which alert types are enabled for your account workspace.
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
            <span>Saved to your account. Email and push delivery are not enabled yet.</span>
          </div>
        </aside>
      </div>
    </PageContainer>
  );
}
