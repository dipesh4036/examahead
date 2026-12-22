"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/reui/popover";
import {
  getBrowserPushStatus,
  type BrowserPushStatus,
} from "@/features/notifications/lib/push-client";

interface NotificationItem {
  id: string;
  category: string;
  title: string;
  recruitmentSlug: string | null;
  unread: boolean;
  createdAt: string;
}

export function NotificationBell({
  authenticated,
}: {
  authenticated: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<NotificationItem[]>([]);
  const [loading, setLoading] = React.useState(authenticated);
  const [pushStatus, setPushStatus] =
    React.useState<BrowserPushStatus>("default");

  React.useEffect(() => {
    let active = true;
    void (async () => {
      const detectedStatus = getBrowserPushStatus();
      if (active) setPushStatus(detectedStatus);
      if (!authenticated) return;
      try {
        const res = await fetch("/api/workspace/notifications");
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          notifications?: NotificationItem[];
        };
        if (active) setItems(data.notifications ?? []);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authenticated]);

  const unreadCount = items.filter((n) => n.unread).length;

  const handleMarkRead = async (id: string) => {
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
    );
    await fetch("/api/workspace/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_read", id, unread: false }),
    });
  };

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
    await fetch("/api/workspace/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read" }),
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-hover active:bg-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Bell className="size-4 shrink-0" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground tabular-nums">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </PopoverTrigger>

      <PopoverContent align="end" className="w-80 p-3">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
          <div className="flex items-center gap-2">
            <span className="type-meta font-semibold text-foreground">
              Notifications
            </span>
            {unreadCount > 0 ? (
              <Badge variant="primary-light">{unreadCount} unread</Badge>
            ) : null}
          </div>
          {authenticated && unreadCount > 0 ? (
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              className="inline-flex min-h-9 items-center gap-1 type-caption font-medium text-primary hover:underline"
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          ) : null}
        </div>

        <div className="max-h-64 overflow-y-auto py-1">
          {!authenticated ? (
            <p className="py-2 type-caption text-muted-foreground">
              Guest browser push alerts are configurable in preferences. Sign in to sync notification history across devices.
            </p>
          ) : loading ? (
            <p className="py-2 type-caption text-muted-foreground">
              Loading notifications...
            </p>
          ) : items.length === 0 ? (
            <p className="py-2 type-caption text-muted-foreground">
              No notifications yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {items.slice(0, 8).map((item) => (
                <li key={item.id} className="flex flex-col gap-1 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={
                        item.unread
                          ? "type-caption font-semibold text-foreground"
                          : "type-caption text-muted-foreground"
                      }
                    >
                      {item.title}
                    </span>
                    {item.unread ? (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(item.id)}
                        className="shrink-0 type-caption font-medium text-primary hover:underline"
                      >
                        Read
                      </button>
                    ) : null}
                  </div>
                  {item.recruitmentSlug ? (
                    <Link
                      href={`/jobs/${item.recruitmentSlug}`}
                      onClick={() => setOpen(false)}
                      className="type-caption text-primary hover:underline"
                    >
                      View details
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
          <span className="type-caption text-muted-foreground">
            Push:{" "}
            {pushStatus === "granted"
              ? "Enabled"
              : pushStatus === "denied"
                ? "Blocked"
                : pushStatus === "unsupported"
                  ? "Unsupported"
                  : "Not enabled"}
          </span>
          <Link
            href={authenticated ? "/me/notifications" : "/notifications"}
            onClick={() => setOpen(false)}
            className="inline-flex min-h-9 items-center type-caption font-medium text-primary hover:underline"
          >
            Preferences
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
