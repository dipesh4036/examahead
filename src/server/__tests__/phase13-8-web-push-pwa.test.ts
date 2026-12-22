import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as webPush from "web-push";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import manifest from "@/app/manifest";
import {
  dispatchNotificationQueueBatch,
  matchesSubscriptionPreferences,
  queueNotificationEvent,
  validatePushEndpointUrl,
} from "@/server/notifications/web-push";

const DB_AVAILABLE = isDatabaseConfigured();

describe("Phase 13.8 Web Push & PWA: Security, Preferences & Manifest", () => {
  it("fails closed when WEB_PUSH_ENABLED or VAPID keys are missing", () => {
    expect(getProductionFeatureControls({}).webPushEnabled).toBe(false);
    expect(
      getProductionFeatureControls({
        WEB_PUSH_ENABLED: "true",
        VAPID_PUBLIC_KEY: "pub",
      }).webPushEnabled
    ).toBe(false);
    expect(
      getProductionFeatureControls({
        WEB_PUSH_ENABLED: "true",
        VAPID_PUBLIC_KEY: "pub",
        VAPID_PRIVATE_KEY: "priv",
      }).webPushEnabled
    ).toBe(true);
  });

  it("blocks SSRF push endpoints (HTTP, loopback, private IP, CGNAT, credentials)", async () => {
    expect((await validatePushEndpointUrl("http://fcm.googleapis.com/send")).ok).toBe(false);
    expect((await validatePushEndpointUrl("https://user:pass@fcm.googleapis.com/send")).ok).toBe(false);
    expect((await validatePushEndpointUrl("https://127.0.0.1/push")).ok).toBe(false);
    expect((await validatePushEndpointUrl("https://10.0.0.5/push")).ok).toBe(false);
    expect((await validatePushEndpointUrl("https://192.168.1.10/push")).ok).toBe(false);
    expect(
      (
        await validatePushEndpointUrl("https://push.example.com/sub", {
          dnsLookup: async () => [{ address: "100.64.0.1" }],
        })
      ).ok
    ).toBe(false);

    const valid = await validatePushEndpointUrl("https://fcm.googleapis.com/fcm/send/test", {
      dnsLookup: async () => [{ address: "142.250.193.106" }],
    });
    expect(valid.ok).toBe(true);
  });

  it("filters subscriptions accurately by board and category", () => {
    const sub = {
      active: true,
      boards: ["GSSSB"],
      newRecruitments: true,
      appDeadlines: false,
      examReminders: true,
      callLettersAndResults: true,
      dateChanges: true,
    };
    expect(matchesSubscriptionPreferences(sub, { category: "new_recruitment", authorityCode: "GSSSB" })).toBe(true);
    expect(matchesSubscriptionPreferences(sub, { category: "new_recruitment", authorityCode: "GPSSB" })).toBe(false);
    expect(matchesSubscriptionPreferences(sub, { category: "app_deadline", authorityCode: "GSSSB" })).toBe(false);
  });

  it("exposes valid PWA manifest and service worker without VAPID_PRIVATE_KEY in client code", () => {
    const m = manifest();
    expect(m.display).toBe("standalone");
    expect(m.theme_color).toBe("#00675B");
    expect(m.icons?.length).toBeGreaterThanOrEqual(2);

    const sw = readFileSync(path.join(process.cwd(), "public/sw.js"), "utf8");
    expect(sw).toContain("showNotification");
    expect(sw).toContain("notificationclick");

    const pushClient = readFileSync(
      path.join(process.cwd(), "src/features/notifications/lib/push-client.ts"),
      "utf8"
    );
    expect(pushClient).not.toContain("VAPID_PRIVATE_KEY");
  });
});

describe.skipIf(!DB_AVAILABLE)(
  "Phase 13.8 Web Push Isolated DB Queue, Deduplication & Expired Cleanup",
  () => {
    it("prevents duplicates, suppresses restricted/unpublished events, delivers EN/GU payloads, and removes 410 Gone subscriptions", async () => {
      const vapid = webPush.generateVAPIDKeys();
      process.env.WEB_PUSH_ENABLED = "true";
      process.env.VAPID_PUBLIC_KEY = vapid.publicKey;
      process.env.VAPID_PRIVATE_KEY = vapid.privateKey;

      const prevRestrictedFlag = process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;
      process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED = "true";

      const dedupKey = `test-push-${Date.now()}`;
      const first = await queueNotificationEvent({
        dedupKey,
        category: "new_recruitment",
        authorityCode: "GSSSB",
        title: "GSSSB Clerk Recruitment",
        titleGu: "GSSSB ક્લાર્ક ભરતી",
        body: "120 vacancies open",
        bodyGu: "120 જગ્યાઓ ઉપલબ્ધ",
        targetUrl: "/jobs",
      });
      expect(first.queued).toBe(true);

      const dup = await queueNotificationEvent({
        dedupKey,
        category: "new_recruitment",
        authorityCode: "GSSSB",
        title: "GSSSB Clerk Recruitment",
        body: "120 vacancies open",
        targetUrl: "/jobs",
      });
      expect(dup.queued).toBe(false);
      expect(dup.duplicate).toBe(true);

      delete process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;
      const restricted = await queueNotificationEvent({
        dedupKey: `${dedupKey}-gpsc`,
        category: "new_recruitment",
        authorityCode: "GPSC",
        title: "GPSC Restricted Notice",
        body: "Should be suppressed",
        targetUrl: "/jobs",
      });
      expect(restricted.suppressed).toBe(true);
      process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED = "true";

      const guSub = await prisma.pushSubscription.create({
        data: {
          endpoint: `https://fcm.googleapis.com/fcm/send/gu-${Date.now()}`,
          p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
          auth: "tBHItJI5svbpez7KI4CCXg",
          language: "gu",
          boards: ["GSSSB"],
        },
      });
      const expiredSub = await prisma.pushSubscription.create({
        data: {
          endpoint: `https://fcm.googleapis.com/fcm/send/exp-${Date.now()}`,
          p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
          auth: "tBHItJI5svbpez7KI4CCXg",
          language: "en",
          boards: ["GSSSB"],
        },
      });

      const deliveredPayloads: string[] = [];
      const res = await dispatchNotificationQueueBatch({
        maxEvents: 5,
        sendNotificationFn: (async (sub, payload) => {
          if (sub.endpoint === expiredSub.endpoint) {
            const err = new Error("Gone") as Error & { statusCode: number };
            err.statusCode = 410;
            throw err;
          }
          deliveredPayloads.push(String(payload));
          return { statusCode: 201, body: "", headers: {} };
        }) as typeof webPush.sendNotification,
      });

      expect(res.enabled).toBe(true);
      expect(res.deliveriesSucceeded).toBe(1);
      expect(res.expiredRemoved).toBe(1);
      expect(deliveredPayloads[0]).toContain("GSSSB ક્લાર્ક ભરતી");

      const remainingExpired = await prisma.pushSubscription.findUnique({
        where: { id: expiredSub.id },
      });
      expect(remainingExpired).toBeNull();

      await prisma.pushSubscription.deleteMany({ where: { id: guSub.id } });
      await prisma.notificationDispatchQueue.deleteMany({ where: { dedupKey } });
      delete process.env.WEB_PUSH_ENABLED;
      delete process.env.VAPID_PUBLIC_KEY;
      delete process.env.VAPID_PRIVATE_KEY;
      if (prevRestrictedFlag === undefined) {
        delete process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;
      } else {
        process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED = prevRestrictedFlag;
      }
    });
  }
);
