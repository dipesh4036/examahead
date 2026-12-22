import { lookup } from "node:dns/promises";
import * as webPush from "web-push";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { logEvent } from "@/lib/logger";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";
import { isPrivateOrInternalHost } from "@/server/sources/http-client";

export type PushNotificationCategory =
  | "new_recruitment"
  | "app_deadline"
  | "exam_reminder"
  | "call_letter_result"
  | "date_change";

export interface QueueNotificationInput {
  dedupKey: string;
  category: PushNotificationCategory;
  authorityCode: string;
  title: string;
  titleGu?: string | null;
  body: string;
  bodyGu?: string | null;
  targetUrl: string;
  isUnpublished?: boolean;
}

export async function validatePushEndpointUrl(
  endpoint: string,
  options?: {
    allowLocalhostForTest?: boolean;
    dnsLookup?: (host: string) => Promise<{ address: string }[]>;
  }
): Promise<{ ok: boolean; error?: string }> {
  let parsed: URL;
  try {
    parsed = new URL(endpoint);
  } catch {
    return { ok: false, error: "Invalid push endpoint URL" };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "Credentials in push endpoint URL are not allowed" };
  }

  if (options?.allowLocalhostForTest && parsed.hostname === "127.0.0.1") {
    return { ok: true };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Push endpoint must use HTTPS" };
  }

  if (isPrivateOrInternalHost(parsed.hostname)) {
    return { ok: false, error: "Blocked private or internal push endpoint host" };
  }

  try {
    const resolveHost =
      options?.dnsLookup ?? ((host: string) => lookup(host, { all: true }));
    const records = await resolveHost(parsed.hostname);
    if (
      records.length === 0 ||
      records.some((r) => isPrivateOrInternalHost(r.address))
    ) {
      return { ok: false, error: "Blocked private or internal resolved push IP" };
    }
  } catch {
    return { ok: false, error: "Unable to resolve push endpoint host" };
  }

  return { ok: true };
}

export function matchesSubscriptionPreferences(
  sub: {
    active: boolean;
    boards: string[];
    newRecruitments: boolean;
    appDeadlines: boolean;
    examReminders: boolean;
    callLettersAndResults: boolean;
    dateChanges: boolean;
  },
  event: { category: string; authorityCode: string }
): boolean {
  if (!sub.active) return false;

  if (sub.boards.length > 0 && !sub.boards.includes(event.authorityCode)) {
    return false;
  }

  switch (event.category) {
    case "new_recruitment":
      return sub.newRecruitments;
    case "app_deadline":
      return sub.appDeadlines;
    case "exam_reminder":
      return sub.examReminders;
    case "call_letter_result":
      return sub.callLettersAndResults;
    case "date_change":
      return sub.dateChanges;
    default:
      return true;
  }
}

export async function queueNotificationEvent(
  input: QueueNotificationInput
): Promise<{ queued: boolean; duplicate?: boolean; suppressed?: boolean }> {
  if (!isDatabaseConfigured()) {
    return { queued: false };
  }

  if (
    input.isUnpublished ||
    isSourceRestrictedFromPublicApi(input.authorityCode)
  ) {
    return { queued: false, suppressed: true };
  }

  const safeUrl =
    input.targetUrl.startsWith("/") && !input.targetUrl.startsWith("//")
      ? input.targetUrl
      : "/updates";

  try {
    await prisma.notificationDispatchQueue.create({
      data: {
        dedupKey: input.dedupKey,
        category: input.category,
        authorityCode: input.authorityCode,
        title: input.title.slice(0, 140),
        titleGu: input.titleGu?.slice(0, 140) ?? null,
        body: input.body.slice(0, 240),
        bodyGu: input.bodyGu?.slice(0, 240) ?? null,
        targetUrl: safeUrl,
        status: "pending",
      },
    });
    return { queued: true };
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "P2002") {
      return { queued: false, duplicate: true };
    }
    throw err;
  }
}

const DEFAULT_SUBSCRIPTION_BATCH_SIZE = 100;
const DELIVERY_CONCURRENCY = 10;
const DEFAULT_DELIVERY_TIMEOUT_MS = 8000;

async function sendWithTimeout(
  sendFn: typeof webPush.sendNotification,
  subscription: webPush.PushSubscription,
  payload: string,
  timeoutMs: number
): Promise<webPush.SendResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      sendFn(subscription, payload),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error(
            `Push delivery timed out after ${timeoutMs}ms`
          ) as Error & { statusCode?: number };
          err.statusCode = 408;
          reject(err);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function dispatchNotificationQueueBatch(options?: {
  maxEvents?: number;
  maxSubscriptionsPerEvent?: number;
  batchSize?: number;
  deliveryTimeoutMs?: number;
  sendNotificationFn?: typeof webPush.sendNotification;
}): Promise<{
  enabled: boolean;
  eventsProcessed: number;
  deliveriesSucceeded: number;
  deliveriesFailed: number;
  expiredRemoved: number;
}> {
  const controls = getProductionFeatureControls();
  if (!controls.webPushEnabled || !isDatabaseConfigured()) {
    return {
      enabled: false,
      eventsProcessed: 0,
      deliveriesSucceeded: 0,
      deliveriesFailed: 0,
      expiredRemoved: 0,
    };
  }

  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim() ?? "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() ?? "";
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:notifications@examahead.local";

  if (!options?.sendNotificationFn) {
    webPush.setVapidDetails(subject, publicKey, privateKey);
  }

  const sendFn =
    options?.sendNotificationFn ??
    ((sub, payload) => webPush.sendNotification(sub, payload));

  const maxEvents = Math.min(25, Math.max(1, options?.maxEvents ?? 10));
  const batchSize = Math.min(
    200,
    Math.max(
      1,
      options?.batchSize ??
        options?.maxSubscriptionsPerEvent ??
        DEFAULT_SUBSCRIPTION_BATCH_SIZE
    )
  );
  const deliveryTimeoutMs = Math.max(
    100,
    options?.deliveryTimeoutMs ?? DEFAULT_DELIVERY_TIMEOUT_MS
  );
  const now = new Date();

  const events = await prisma.notificationDispatchQueue.findMany({
    where: {
      status: { in: ["pending", "failed"] },
      attempts: { lt: 5 },
      OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
    },
    orderBy: [{ createdAt: "asc" }],
    take: maxEvents,
  });

  let eventsProcessed = 0;
  let deliveriesSucceeded = 0;
  let deliveriesFailed = 0;
  let expiredRemoved = 0;
  const deletedSubIds = new Set<string>();

  for (const ev of events) {
    if (isSourceRestrictedFromPublicApi(ev.authorityCode)) {
      await prisma.notificationDispatchQueue.update({
        where: { id: ev.id },
        data: { status: "suppressed", lastError: "Source restricted" },
      });
      continue;
    }

    eventsProcessed += 1;
    let anyTransientFailure = false;
    let cursor: string | undefined;

    while (true) {
      const cursorDeleted = cursor !== undefined && deletedSubIds.has(cursor);
      const page = await prisma.pushSubscription.findMany({
        where: {
          active: true,
          ...(cursor && cursorDeleted ? { id: { gt: cursor } } : {}),
        },
        ...(cursor && !cursorDeleted
          ? { cursor: { id: cursor }, skip: 1 }
          : {}),
        orderBy: { id: "asc" },
        take: batchSize,
      });

      if (page.length === 0) {
        break;
      }

      const lastSubId = page[page.length - 1].id;
      const eligibleSubs = page.filter(
        (sub) =>
          !deletedSubIds.has(sub.id) && matchesSubscriptionPreferences(sub, ev)
      );

      for (let i = 0; i < eligibleSubs.length; i += DELIVERY_CONCURRENCY) {
        const chunk = eligibleSubs.slice(i, i + DELIVERY_CONCURRENCY);
        const results = await Promise.allSettled(
          chunk.map(async (sub) => {
            const useGu = sub.language === "gu" && ev.titleGu;
            const payload = JSON.stringify({
              title: useGu ? ev.titleGu : ev.title,
              body: useGu && ev.bodyGu ? ev.bodyGu : ev.body,
              url: ev.targetUrl,
              tag: ev.dedupKey,
            });

            await sendWithTimeout(
              sendFn,
              {
                endpoint: sub.endpoint,
                keys: { p256dh: sub.p256dh, auth: sub.auth },
              },
              payload,
              deliveryTimeoutMs
            );
          })
        );

        for (let j = 0; j < results.length; j += 1) {
          const result = results[j];
          const sub = chunk[j];
          if (result.status === "fulfilled") {
            deliveriesSucceeded += 1;
            await prisma.pushSubscription.update({
              where: { id: sub.id },
              data: {
                lastNotifiedAt: new Date(),
                failureCount: 0,
                lastError: null,
              },
            });
          } else {
            const statusCode = (
              result.reason as { statusCode?: number } | null
            )?.statusCode;
            if (statusCode === 404 || statusCode === 410) {
              deletedSubIds.add(sub.id);
              const del = await prisma.pushSubscription.deleteMany({
                where: { id: sub.id },
              });
              expiredRemoved += del.count;
            } else {
              deliveriesFailed += 1;
              anyTransientFailure = true;
              await prisma.pushSubscription.update({
                where: { id: sub.id },
                data: {
                  failureCount: { increment: 1 },
                  lastError: `Push status ${statusCode ?? "unknown"}`,
                },
              });
            }
          }
        }
      }

      if (page.length < batchSize) {
        break;
      }
      cursor = lastSubId;
    }

    const nextAttempts = ev.attempts + 1;
    await prisma.notificationDispatchQueue.update({
      where: { id: ev.id },
      data: anyTransientFailure
        ? {
            status: "failed",
            attempts: nextAttempts,
            nextRetryAt: new Date(Date.now() + 60_000 * 2 ** nextAttempts),
            lastError: "One or more push deliveries failed transiently",
          }
        : {
            status: "sent",
            sentAt: new Date(),
            lastError: null,
          },
    });
  }

  logEvent("info", "notifications.webpush.batch", {
    eventsProcessed,
    deliveriesSucceeded,
    deliveriesFailed,
    expiredRemoved,
  });

  return {
    enabled: true,
    eventsProcessed,
    deliveriesSucceeded,
    deliveriesFailed,
    expiredRemoved,
  };
}
