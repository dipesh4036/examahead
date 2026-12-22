"use client";

export type BrowserPushStatus =
  | "unsupported"
  | "default"
  | "granted"
  | "denied";

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function getBrowserPushStatus(): BrowserPushStatus {
  if (
    typeof window === "undefined" ||
    !("Notification" in window) ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window)
  ) {
    return "unsupported";
  }
  return Notification.permission as BrowserPushStatus;
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (getBrowserPushStatus() === "unsupported") return null;
  try {
    const reg = await navigator.serviceWorker.register("/sw.js");
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function registerAndSubscribePush(options: {
  publicKey: string;
  language: "en" | "gu";
  boards: string[];
  newRecruitments: boolean;
  appDeadlines: boolean;
  examReminders: boolean;
  callLettersAndResults: boolean;
  dateChanges: boolean;
}): Promise<{ ok: boolean; endpoint?: string; error?: string }> {
  const status = getBrowserPushStatus();
  if (status === "unsupported") {
    return { ok: false, error: "Push notifications are not supported on this browser." };
  }

  // Request permission strictly inside user-initiated click handler
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      error:
        permission === "denied"
          ? "Browser notification permission was denied."
          : "Notification permission was dismissed.",
    };
  }

  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(options.publicKey),
    });
  }

  const json = subscription.toJSON();
  const res = await fetch("/api/notifications/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      consent: true,
      endpoint: subscription.endpoint,
      keys: {
        p256dh: json.keys?.p256dh ?? "",
        auth: json.keys?.auth ?? "",
      },
      language: options.language,
      boards: options.boards,
      newRecruitments: options.newRecruitments,
      appDeadlines: options.appDeadlines,
      examReminders: options.examReminders,
      callLettersAndResults: options.callLettersAndResults,
      dateChanges: options.dateChanges,
    }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: err.error ?? "Failed to save push subscription." };
  }

  return { ok: true, endpoint: subscription.endpoint };
}

export async function unsubscribePush(): Promise<{ ok: boolean; error?: string }> {
  const sub = await getExistingPushSubscription();
  if (!sub) return { ok: true };

  const endpoint = sub.endpoint;
  await fetch("/api/notifications/push/subscribe", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint }),
  });
  await sub.unsubscribe();
  return { ok: true };
}
