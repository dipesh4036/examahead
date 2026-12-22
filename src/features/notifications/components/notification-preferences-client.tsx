"use client";

import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Switch } from "@/components/reui/switch";
import {
  getBrowserPushStatus,
  getExistingPushSubscription,
  registerAndSubscribePush,
  unsubscribePush,
  type BrowserPushStatus,
} from "@/features/notifications/lib/push-client";

const BOARD_OPTIONS = [
  { code: "GSSSB", label: "GSSSB" },
  { code: "GPSSB", label: "GPSSB" },
  { code: "GHC", label: "Gujarat High Court" },
  { code: "GPRB", label: "GPRB" },
] as const;

export function NotificationPreferencesClient() {
  const [pushStatus, setPushStatus] =
    React.useState<BrowserPushStatus>("default");
  const [serverEnabled, setServerEnabled] = React.useState(false);
  const [publicKey, setPublicKey] = React.useState<string | null>(null);
  const [isSubscribed, setIsSubscribed] = React.useState(false);
  const [activeEndpoint, setActiveEndpoint] = React.useState<string | null>(null);

  const [language, setLanguage] = React.useState<"en" | "gu">("en");
  const [boards, setBoards] = React.useState<string[]>([]);
  const [newRecruitments, setNewRecruitments] = React.useState(true);
  const [appDeadlines, setAppDeadlines] = React.useState(true);
  const [examReminders, setExamReminders] = React.useState(true);
  const [callLettersAndResults, setCallLettersAndResults] = React.useState(true);
  const [dateChanges, setDateChanges] = React.useState(true);
  const [optInConsent, setOptInConsent] = React.useState(false);

  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    kind: "success" | "destructive";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    let active = true;
    void (async () => {
      const detectedStatus = getBrowserPushStatus();
      if (active) setPushStatus(detectedStatus);
      try {
        const res = await fetch("/api/notifications/push/config");
        if (res.ok && active) {
          const data = (await res.json()) as {
            enabled: boolean;
            publicKey: string | null;
          };
          setServerEnabled(data.enabled);
          setPublicKey(data.publicKey);
        }
      } catch {
        // Keep fail-closed
      }
      const existing = await getExistingPushSubscription();
      if (existing && active) {
        setIsSubscribed(true);
        setActiveEndpoint(existing.endpoint);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleBoard = (code: string) => {
    setBoards((prev) =>
      prev.includes(code) ? prev.filter((b) => b !== code) : [...prev, code]
    );
  };

  const handleSubscribe = async () => {
    if (busy) return;
    if (!optInConsent) {
      setFeedback({
        kind: "destructive",
        text: "Please confirm opt-in consent before enabling browser push notifications.",
      });
      return;
    }
    if (!serverEnabled || !publicKey) {
      setFeedback({
        kind: "destructive",
        text: "Web Push notifications are currently disabled on the server (WEB_PUSH_ENABLED=false).",
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const result = await registerAndSubscribePush({
        publicKey,
        language,
        boards,
        newRecruitments,
        appDeadlines,
        examReminders,
        callLettersAndResults,
        dateChanges,
      });
      setPushStatus(getBrowserPushStatus());
      if (!result.ok) {
        setFeedback({
          kind: "destructive",
          text: result.error ?? "Unable to subscribe.",
        });
        return;
      }
      setIsSubscribed(true);
      setActiveEndpoint(result.endpoint ?? null);
      setFeedback({
        kind: "success",
        text: "Web Push alerts enabled for this device.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePrefs = async () => {
    if (!activeEndpoint || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/notifications/push/subscribe", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: activeEndpoint,
          language,
          boards,
          newRecruitments,
          appDeadlines,
          examReminders,
          callLettersAndResults,
          dateChanges,
        }),
      });
      if (!res.ok) {
        setFeedback({
          kind: "destructive",
          text: "Failed to update push preferences.",
        });
        return;
      }
      setFeedback({ kind: "success", text: "Preferences saved." });
    } finally {
      setBusy(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await unsubscribePush();
      setIsSubscribed(false);
      setActiveEndpoint(null);
      setFeedback({
        kind: "success",
        text: "Unsubscribed from browser push notifications on this device.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-heading text-foreground">
          Notification Preferences / સૂચના પસંદગીઓ
        </h1>
        <p className="type-meta text-muted-foreground">
          Choose boards, alert categories, and English or Gujarati browser notifications
        </p>
      </div>

      {!serverEnabled ? (
        <Alert variant="info">
          <AlertTitle>Web Push Service Currently Disabled</AlertTitle>
          <AlertDescription>
            Server-side Web Push delivery is fail-closed in this environment until VAPID configuration and compliance verification are enabled.
          </AlertDescription>
        </Alert>
      ) : null}

      {pushStatus === "denied" ? (
        <Alert variant="warning">
          <AlertTitle>Browser Permission Blocked</AlertTitle>
          <AlertDescription>
            Notifications are blocked in your browser settings. Enable notifications for this site in browser settings to receive push alerts.
          </AlertDescription>
        </Alert>
      ) : null}

      {pushStatus === "unsupported" ? (
        <Alert variant="warning">
          <AlertTitle>Browser Push Not Supported</AlertTitle>
          <AlertDescription>
            This browser context does not support Web Push. On iOS Safari, add ExamAhead to your Home Screen first (iOS 16.4+).
          </AlertDescription>
        </Alert>
      ) : null}

      {feedback ? (
        <Alert variant={feedback.kind}>
          <AlertTitle>
            {feedback.kind === "success" ? "Updated" : "Action Needed"}
          </AlertTitle>
          <AlertDescription>{feedback.text}</AlertDescription>
        </Alert>
      ) : null}

      <Frame>
        <FrameHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FrameTitle>Alert Categories</FrameTitle>
            <Badge variant={isSubscribed ? "success-light" : "outline"}>
              {isSubscribed ? "Subscribed" : "Not subscribed"}
            </Badge>
          </div>
          <FrameDescription>
            Personal data is never included in push notification payloads.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="pref-new-rec" className="type-body font-medium text-foreground">
              New recruitment alerts
            </label>
            <Switch
              id="pref-new-rec"
              checked={newRecruitments}
              onCheckedChange={setNewRecruitments}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="pref-deadlines" className="type-body font-medium text-foreground">
              Application deadline reminders
            </label>
            <Switch
              id="pref-deadlines"
              checked={appDeadlines}
              onCheckedChange={setAppDeadlines}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="pref-exams" className="type-body font-medium text-foreground">
              Exam reminders
            </label>
            <Switch
              id="pref-exams"
              checked={examReminders}
              onCheckedChange={setExamReminders}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="pref-results" className="type-body font-medium text-foreground">
              Call letters, results &amp; answer keys
            </label>
            <Switch
              id="pref-results"
              checked={callLettersAndResults}
              onCheckedChange={setCallLettersAndResults}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="pref-changes" className="type-body font-medium text-foreground">
              Date changes &amp; cancellations
            </label>
            <Switch
              id="pref-changes"
              checked={dateChanges}
              onCheckedChange={setDateChanges}
            />
          </div>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>Boards &amp; Language</FrameTitle>
          <FrameDescription>
            Leave all boards unchecked to receive permitted updates across all available boards.
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {BOARD_OPTIONS.map((b) => {
              const selected = boards.includes(b.code);
              return (
                <button
                  key={b.code}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleBoard(b.code)}
                  className={
                    selected
                      ? "inline-flex min-h-11 items-center rounded-md bg-selected px-3 type-meta font-semibold text-selected-foreground"
                      : "inline-flex min-h-11 items-center rounded-md border border-border bg-card px-3 type-meta font-medium text-foreground hover:bg-hover"
                  }
                >
                  {b.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="type-meta font-medium text-foreground">
              Notification language:
            </span>
            <button
              type="button"
              aria-pressed={language === "en"}
              onClick={() => setLanguage("en")}
              className={
                language === "en"
                  ? "inline-flex min-h-11 items-center rounded-md bg-selected px-3 type-meta font-semibold text-selected-foreground"
                  : "inline-flex min-h-11 items-center rounded-md border border-border bg-card px-3 type-meta font-medium text-foreground"
              }
            >
              English
            </button>
            <button
              type="button"
              aria-pressed={language === "gu"}
              onClick={() => setLanguage("gu")}
              className={
                language === "gu"
                  ? "inline-flex min-h-11 items-center rounded-md bg-selected px-3 type-meta font-semibold text-selected-foreground"
                  : "inline-flex min-h-11 items-center rounded-md border border-border bg-card px-3 type-meta font-medium text-foreground"
              }
            >
              ગુજરાતી
            </button>
          </div>

          {!isSubscribed ? (
            <label className="flex items-start gap-2.5 pt-2 type-body text-foreground">
              <input
                type="checkbox"
                checked={optInConsent}
                onChange={(e) => setOptInConsent(e.target.checked)}
                className="mt-1 size-4 accent-primary"
              />
              <span>
                I opt in to receive browser push notifications for ExamAhead exam updates and can unsubscribe anytime.
              </span>
            </label>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!isSubscribed ? (
              <button
                type="button"
                disabled={busy || pushStatus === "unsupported" || pushStatus === "denied"}
                onClick={() => void handleSubscribe()}
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-5 type-body font-medium text-primary-foreground transition-colors hover:opacity-95 disabled:opacity-50"
              >
                {busy ? "Enabling..." : "Enable Push Notifications"}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleUpdatePrefs()}
                  className="inline-flex min-h-11 items-center rounded-md bg-primary px-5 type-body font-medium text-primary-foreground transition-colors hover:opacity-95 disabled:opacity-50"
                >
                  Save Preferences
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleUnsubscribe()}
                  className="inline-flex min-h-11 items-center rounded-md border border-input bg-card px-4 type-body font-medium text-foreground transition-colors hover:bg-hover disabled:opacity-50"
                >
                  Unsubscribe
                </button>
              </>
            )}
          </div>
        </FramePanel>
      </Frame>
    </div>
  );
}
