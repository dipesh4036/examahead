import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getAdminEmails, isDatabaseConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { logEvent } from "@/lib/logger";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";
import {
  dispatchNotificationQueueBatch,
  queueNotificationEvent,
} from "@/server/notifications/web-push";

const notificationActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("retry_failed"),
  }),
  z.object({
    action: z.literal("cleanup_expired"),
  }),
  z.object({
    action: z.literal("send_test"),
    authorityCode: z.string().trim().min(2).max(20).optional(),
    title: z.string().trim().min(1).max(140).optional(),
    body: z.string().trim().min(1).max(240).optional(),
  }),
  z.object({
    action: z.literal("dispatch_batch"),
  }),
]);

async function requireAdminSession() {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const rl = await checkDistributedRateLimit(
    `admin:notifications:${session.user.id}`,
    20
  );
  if (!rl.allowed) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Too many requests" }, { status: 429 }),
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Database not configured" },
        { status: 503 }
      ),
    };
  }

  const adminEmails = getAdminEmails();
  const isEmailAdmin =
    session.user.email !== null &&
    session.user.email !== undefined &&
    adminEmails.includes(session.user.email.toLowerCase());

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (dbUser?.role !== "admin" && !isEmailAdmin) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { ok: true as const, userId: session.user.id };
}

export async function GET() {
  const authResult = await requireAdminSession();
  if (!authResult.ok) {
    return authResult.response;
  }

  const [
    pendingCount,
    sentCount,
    failedCount,
    suppressedCount,
    recentQueueItems,
    activeSubscriptionCount,
    failedSubscriptionCount,
  ] = await Promise.all([
    prisma.notificationDispatchQueue.count({ where: { status: "pending" } }),
    prisma.notificationDispatchQueue.count({ where: { status: "sent" } }),
    prisma.notificationDispatchQueue.count({ where: { status: "failed" } }),
    prisma.notificationDispatchQueue.count({ where: { status: "suppressed" } }),
    prisma.notificationDispatchQueue.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        dedupKey: true,
        category: true,
        authorityCode: true,
        title: true,
        status: true,
        attempts: true,
        lastError: true,
        createdAt: true,
        sentAt: true,
      },
    }),
    prisma.pushSubscription.count({
      where: { active: true },
    }),
    prisma.pushSubscription.count({
      where: {
        OR: [{ active: false }, { failureCount: { gte: 5 } }],
      },
    }),
  ]);

  const controls = getProductionFeatureControls();

  return NextResponse.json({
    queueCounts: {
      pending: pendingCount,
      sent: sentCount,
      failed: failedCount,
      suppressed: suppressedCount,
    },
    recentQueueItems,
    subscriptions: {
      activeSubscriptionCount,
      failedSubscriptionCount,
    },
    webPushEnabled: controls.webPushEnabled,
  });
}

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const authResult = await requireAdminSession();
  if (!authResult.ok) {
    return authResult.response;
  }

  const bodyResult = await readJsonWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = notificationActionSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid action", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  switch (data.action) {
    case "retry_failed": {
      const updated = await prisma.notificationDispatchQueue.updateMany({
        where: {
          status: "failed",
          attempts: { lt: 5 },
        },
        data: {
          status: "pending",
          nextRetryAt: null,
          lastError: null,
        },
      });

      logEvent("info", "admin.notifications.retry_failed", {
        actorUserId: authResult.userId,
        resetCount: updated.count,
      });

      return NextResponse.json({
        ok: true,
        action: "retry_failed",
        resetCount: updated.count,
      });
    }

    case "cleanup_expired": {
      const deleted = await prisma.pushSubscription.deleteMany({
        where: {
          OR: [{ active: false }, { failureCount: { gte: 5 } }],
        },
      });

      logEvent("info", "admin.notifications.cleanup_expired", {
        actorUserId: authResult.userId,
        deletedCount: deleted.count,
      });

      return NextResponse.json({
        ok: true,
        action: "cleanup_expired",
        deletedCount: deleted.count,
      });
    }

    case "send_test": {
      const authorityCode = (data.authorityCode ?? "GSSSB").toUpperCase();
      const dedupKey = `admin-test:${authorityCode}:${Date.now()}`;
      const result = await queueNotificationEvent({
        dedupKey,
        category: "new_recruitment",
        authorityCode,
        title: data.title ?? `${authorityCode} Test Notification`,
        body:
          data.body ??
          "ExamAhead admin test notification queued for push delivery.",
        targetUrl: "/updates",
      });

      logEvent("info", "admin.notifications.send_test", {
        actorUserId: authResult.userId,
        authorityCode,
        dedupKey,
        queued: result.queued,
        suppressed: result.suppressed ?? false,
      });

      return NextResponse.json({
        ok: true,
        action: "send_test",
        authorityCode,
        dedupKey,
        ...result,
      });
    }

    case "dispatch_batch": {
      const report = await dispatchNotificationQueueBatch({ maxEvents: 10 });

      logEvent("info", "admin.notifications.dispatch_batch", {
        actorUserId: authResult.userId,
        ...report,
      });

      return NextResponse.json({
        ok: true,
        action: "dispatch_batch",
        report,
      });
    }
  }
}
