import { afterEach, describe, expect, it, mock } from "bun:test";
import * as webPush from "web-push";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";
import { dispatchNotificationQueueBatch } from "@/server/notifications/web-push";

let currentSession: {
  user: {
    id: string;
    email?: string | null;
    role?: string | null;
    onboardingCompleted?: boolean;
  };
} | null = null;

mock.module("server-only", () => ({}));
mock.module("@/auth", () => ({
  auth: async () => currentSession,
}));

const DB_AVAILABLE = isDatabaseConfigured();
const TEST_P256DH =
  "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM";
const TEST_AUTH = "tBHItJI5svbpez7KI4CCXg";

describe("Phase 13.14 Compliance & Web Push Cryptography / Fail-Closed Guards", () => {
  afterEach(() => {
    currentSession = null;
  });

  it("signs VAPID headers and encrypts push payload using real web-push without network calls", () => {
    const vapidKeys = webPush.generateVAPIDKeys();
    expect(vapidKeys.publicKey.length).toBeGreaterThan(20);
    expect(vapidKeys.privateKey.length).toBeGreaterThan(20);

    const payload = JSON.stringify({
      title: "GSSSB Exam Update",
      body: "Call letter released",
      url: "/updates",
      tag: "test-vapid-crypto",
    });

    const details = webPush.generateRequestDetails(
      {
        endpoint: "https://fcm.googleapis.com/fcm/send/real-crypto-check",
        keys: { p256dh: TEST_P256DH, auth: TEST_AUTH },
      },
      payload,
      {
        vapidDetails: {
          subject: "mailto:notifications@examahead.local",
          publicKey: vapidKeys.publicKey,
          privateKey: vapidKeys.privateKey,
        },
      }
    );

    expect(details.method).toBe("POST");
    expect(details.endpoint).toBe(
      "https://fcm.googleapis.com/fcm/send/real-crypto-check"
    );
    expect(Buffer.isBuffer(details.body)).toBe(true);
    expect(details.body.length).toBeGreaterThan(0);
    expect(details.body.toString("utf8")).not.toContain("Call letter released");
    expect(details.headers.Authorization).toContain("vapid t=");
    expect(details.headers.Authorization).toContain(`k=${vapidKeys.publicKey}`);
    expect(details.headers["Content-Encoding"]).toBe("aes128gcm");
  });

  it("fails closed in isSourceRestrictedFromPublicApi for restricted, unverified, and unknown boards", () => {
    const envWithoutOverride: Record<string, string | undefined> = {};
    expect(isSourceRestrictedFromPublicApi("GPSC", envWithoutOverride)).toBe(
      true
    );
    expect(
      isSourceRestrictedFromPublicApi("GPSC_OJAS", envWithoutOverride)
    ).toBe(true);
    expect(isSourceRestrictedFromPublicApi("GSSSB", envWithoutOverride)).toBe(
      true
    );
    expect(isSourceRestrictedFromPublicApi("GPSSB", envWithoutOverride)).toBe(
      true
    );
    expect(isSourceRestrictedFromPublicApi("OJAS", envWithoutOverride)).toBe(
      true
    );
    expect(
      isSourceRestrictedFromPublicApi("UNKNOWN_BOARD", envWithoutOverride)
    ).toBe(true);

    expect(
      isSourceRestrictedFromPublicApi("GSSSB", {
        RESTRICTED_SOURCE_PUBLICATION_ENABLED: "false",
      })
    ).toBe(true);

    expect(
      isSourceRestrictedFromPublicApi("GSSSB", {
        RESTRICTED_SOURCE_PUBLICATION_ENABLED: "true",
      })
    ).toBe(false);
  });

  it("keeps WEB_PUSH_ENABLED fail-closed when VAPID keys are missing", async () => {
    expect(getProductionFeatureControls({}).webPushEnabled).toBe(false);
    expect(
      getProductionFeatureControls({
        WEB_PUSH_ENABLED: "true",
        VAPID_PUBLIC_KEY: "only-public",
      }).webPushEnabled
    ).toBe(false);
    expect(
      getProductionFeatureControls({
        WEB_PUSH_ENABLED: "true",
        VAPID_PRIVATE_KEY: "only-private",
      }).webPushEnabled
    ).toBe(false);

    const prevEnabled = process.env.WEB_PUSH_ENABLED;
    const prevPub = process.env.VAPID_PUBLIC_KEY;
    const prevPriv = process.env.VAPID_PRIVATE_KEY;

    try {
      process.env.WEB_PUSH_ENABLED = "true";
      delete process.env.VAPID_PUBLIC_KEY;
      delete process.env.VAPID_PRIVATE_KEY;

      const res = await dispatchNotificationQueueBatch({ maxEvents: 1 });
      expect(res.enabled).toBe(false);
      expect(res.eventsProcessed).toBe(0);
    } finally {
      if (prevEnabled === undefined) delete process.env.WEB_PUSH_ENABLED;
      else process.env.WEB_PUSH_ENABLED = prevEnabled;
      if (prevPub === undefined) delete process.env.VAPID_PUBLIC_KEY;
      else process.env.VAPID_PUBLIC_KEY = prevPub;
      if (prevPriv === undefined) delete process.env.VAPID_PRIVATE_KEY;
      else process.env.VAPID_PRIVATE_KEY = prevPriv;
    }
  });
});

describe.skipIf(!DB_AVAILABLE)(
  "Phase 13.14 Isolated DB Web Push Pagination, 410 Cleanup & Suppression",
  () => {
    const createdSubIds: string[] = [];
    const createdEventIds: string[] = [];

    const prevWebPushEnabled = process.env.WEB_PUSH_ENABLED;
    const prevVapidPublic = process.env.VAPID_PUBLIC_KEY;
    const prevVapidPrivate = process.env.VAPID_PRIVATE_KEY;
    const prevRestrictedPub = process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;

    afterEach(async () => {
      currentSession = null;

      if (createdSubIds.length > 0) {
        await prisma.pushSubscription.deleteMany({
          where: { id: { in: createdSubIds.splice(0) } },
        });
      }
      if (createdEventIds.length > 0) {
        await prisma.notificationDispatchQueue.deleteMany({
          where: { id: { in: createdEventIds.splice(0) } },
        });
      }

      if (prevWebPushEnabled === undefined) delete process.env.WEB_PUSH_ENABLED;
      else process.env.WEB_PUSH_ENABLED = prevWebPushEnabled;
      if (prevVapidPublic === undefined) delete process.env.VAPID_PUBLIC_KEY;
      else process.env.VAPID_PUBLIC_KEY = prevVapidPublic;
      if (prevVapidPrivate === undefined) delete process.env.VAPID_PRIVATE_KEY;
      else process.env.VAPID_PRIVATE_KEY = prevVapidPrivate;
      if (prevRestrictedPub === undefined) {
        delete process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;
      } else {
        process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED = prevRestrictedPub;
      }
    });

    it("paginates beyond 100 active subscriptions (115 active + 1 expired 410) with zero truncation and cleans up 410", async () => {
      const vapid = webPush.generateVAPIDKeys();
      process.env.WEB_PUSH_ENABLED = "true";
      process.env.VAPID_PUBLIC_KEY = vapid.publicKey;
      process.env.VAPID_PRIVATE_KEY = vapid.privateKey;
      process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED = "true";

      const runTag = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const activeCount = 115;

      const activeSubs = await Promise.all(
        Array.from({ length: activeCount }, (_, idx) =>
          prisma.pushSubscription.create({
            data: {
              endpoint: `https://fcm.googleapis.com/fcm/send/p1314-${runTag}-${idx}`,
              p256dh: TEST_P256DH,
              auth: TEST_AUTH,
              language: idx % 2 === 0 ? "en" : "gu",
              boards: ["GSSSB"],
            },
          })
        )
      );
      createdSubIds.push(...activeSubs.map((s) => s.id));

      const expiredSub = await prisma.pushSubscription.create({
        data: {
          endpoint: `https://fcm.googleapis.com/fcm/send/p1314-expired-${runTag}`,
          p256dh: TEST_P256DH,
          auth: TEST_AUTH,
          language: "en",
          boards: ["GSSSB"],
        },
      });
      createdSubIds.push(expiredSub.id);

      const ev = await prisma.notificationDispatchQueue.create({
        data: {
          dedupKey: `p1314-paginated-${runTag}`,
          category: "new_recruitment",
          authorityCode: "GSSSB",
          title: "GSSSB Pagination Test",
          titleGu: "GSSSB પેજિનેશન ટેસ્ટ",
          body: "Testing cursor pagination beyond 100 subscriptions",
          bodyGu: "100 થી વધુ સબ્સ્ક્રિપ્શન ટેસ્ટ",
          targetUrl: "/updates",
          status: "pending",
        },
      });
      createdEventIds.push(ev.id);

      const deliveredEndpoints = new Set<string>();
      const res = await dispatchNotificationQueueBatch({
        maxEvents: 5,
        sendNotificationFn: (async (sub) => {
          if (sub.endpoint === expiredSub.endpoint) {
            const err = new Error("Gone") as Error & { statusCode: number };
            err.statusCode = 410;
            throw err;
          }
          deliveredEndpoints.add(sub.endpoint);
          return { statusCode: 201, body: "", headers: {} };
        }) as typeof webPush.sendNotification,
      });

      expect(res.enabled).toBe(true);
      expect(res.eventsProcessed).toBeGreaterThanOrEqual(1);
      expect(res.expiredRemoved).toBeGreaterThanOrEqual(1);

      for (const sub of activeSubs) {
        expect(deliveredEndpoints.has(sub.endpoint)).toBe(true);
      }

      const deletedRow = await prisma.pushSubscription.findUnique({
        where: { id: expiredSub.id },
      });
      expect(deletedRow).toBeNull();
    });

    it("suppresses restricted and unverified authority events (GPSC, GSSSB, UNKNOWN) during batch dispatch", async () => {
      const vapid = webPush.generateVAPIDKeys();
      process.env.WEB_PUSH_ENABLED = "true";
      process.env.VAPID_PUBLIC_KEY = vapid.publicKey;
      process.env.VAPID_PRIVATE_KEY = vapid.privateKey;
      delete process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;

      const runTag = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const sub = await prisma.pushSubscription.create({
        data: {
          endpoint: `https://fcm.googleapis.com/fcm/send/p1314-suppress-${runTag}`,
          p256dh: TEST_P256DH,
          auth: TEST_AUTH,
          language: "en",
          boards: [],
        },
      });
      createdSubIds.push(sub.id);

      const authorities = ["GPSC", "GSSSB", "UNKNOWN"] as const;
      const queuedEvents = await Promise.all(
        authorities.map((authorityCode) =>
          prisma.notificationDispatchQueue.create({
            data: {
              dedupKey: `p1314-suppress-${authorityCode}-${runTag}`,
              category: "new_recruitment",
              authorityCode,
              title: `${authorityCode} Notice`,
              body: "Should be suppressed",
              targetUrl: "/updates",
              status: "pending",
            },
          })
        )
      );
      createdEventIds.push(...queuedEvents.map((e) => e.id));

      let sendCalls = 0;
      const res = await dispatchNotificationQueueBatch({
        maxEvents: 10,
        sendNotificationFn: (async () => {
          sendCalls += 1;
          return { statusCode: 201, body: "", headers: {} };
        }) as typeof webPush.sendNotification,
      });

      expect(res.enabled).toBe(true);
      expect(res.eventsProcessed).toBe(0);
      expect(res.deliveriesSucceeded).toBe(0);
      expect(sendCalls).toBe(0);

      const updatedRows = await prisma.notificationDispatchQueue.findMany({
        where: { id: { in: queuedEvents.map((e) => e.id) } },
      });
      expect(updatedRows).toHaveLength(3);
      for (const row of updatedRows) {
        expect(row.status).toBe("suppressed");
        expect(row.lastError).toBe("Source restricted");
      }
    });
  }
);
