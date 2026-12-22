import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalSessionUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";
import { validatePushEndpointUrl } from "@/server/notifications/web-push";

const subscribeSchema = z.object({
  consent: z.literal(true, {
    message: "Explicit opt-in consent is required for push notifications.",
  }),
  endpoint: z.string().url().max(1000),
  keys: z.object({
    p256dh: z.string().min(16).max(512),
    auth: z.string().min(8).max(256),
  }),
  language: z.enum(["en", "gu"]).optional().default("en"),
  boards: z.array(z.string().max(32)).max(15).optional().default([]),
  newRecruitments: z.boolean().optional().default(true),
  appDeadlines: z.boolean().optional().default(true),
  examReminders: z.boolean().optional().default(true),
  callLettersAndResults: z.boolean().optional().default(true),
  dateChanges: z.boolean().optional().default(true),
});

const patchPrefsSchema = z.object({
  endpoint: z.string().url().max(1000),
  language: z.enum(["en", "gu"]).optional(),
  boards: z.array(z.string().max(32)).max(15).optional(),
  newRecruitments: z.boolean().optional(),
  appDeadlines: z.boolean().optional(),
  examReminders: z.boolean().optional(),
  callLettersAndResults: z.boolean().optional(),
  dateChanges: z.boolean().optional(),
});

const unsubscribeSchema = z.object({
  endpoint: z.string().url().max(1000),
});

function rateLimitKey(request: Request, userId?: string): string {
  if (userId) return `push:user:${userId}`;
  const forwarded = request.headers.get("x-forwarded-for") ?? "unknown";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const hash = createHash("sha256").update(ip).digest("hex").slice(0, 16);
  return `push:ip:${hash}`;
}

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  if (!getProductionFeatureControls().webPushEnabled) {
    return NextResponse.json(
      { error: "Web Push notifications are currently disabled." },
      { status: 503 }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const user = await getOptionalSessionUser();
  const rl = await checkDistributedRateLimit(rateLimitKey(request, user?.id), 15);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const bodyResult = await readJsonWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = subscribeSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const ssrf = await validatePushEndpointUrl(parsed.data.endpoint);
  if (!ssrf.ok) {
    return NextResponse.json(
      { error: ssrf.error ?? "Invalid push endpoint" },
      { status: 400 }
    );
  }

  const existing = await prisma.pushSubscription.findUnique({
    where: { endpoint: parsed.data.endpoint },
    select: { id: true, userId: true },
  });

  // Never allow claiming or mutating another user's subscription endpoint.
  if (existing?.userId && existing.userId !== user?.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const saved = existing
    ? await prisma.pushSubscription.update({
        where: { endpoint: parsed.data.endpoint },
        data: {
          // Bind anonymous subscription to the authenticated owner; never change owner otherwise.
          ...(user?.id && !existing.userId ? { userId: user.id } : {}),
          p256dh: parsed.data.keys.p256dh,
          auth: parsed.data.keys.auth,
          language: parsed.data.language,
          boards: parsed.data.boards,
          newRecruitments: parsed.data.newRecruitments,
          appDeadlines: parsed.data.appDeadlines,
          examReminders: parsed.data.examReminders,
          callLettersAndResults: parsed.data.callLettersAndResults,
          dateChanges: parsed.data.dateChanges,
          active: true,
          failureCount: 0,
          lastError: null,
        },
        select: { id: true, language: true, boards: true, active: true },
      })
    : await prisma.pushSubscription.create({
        data: {
          userId: user?.id ?? null,
          endpoint: parsed.data.endpoint,
          p256dh: parsed.data.keys.p256dh,
          auth: parsed.data.keys.auth,
          language: parsed.data.language,
          boards: parsed.data.boards,
          newRecruitments: parsed.data.newRecruitments,
          appDeadlines: parsed.data.appDeadlines,
          examReminders: parsed.data.examReminders,
          callLettersAndResults: parsed.data.callLettersAndResults,
          dateChanges: parsed.data.dateChanges,
          active: true,
        },
        select: { id: true, language: true, boards: true, active: true },
      });

  return NextResponse.json({ ok: true, subscription: saved }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const user = await getOptionalSessionUser();
  const rl = await checkDistributedRateLimit(rateLimitKey(request, user?.id), 20);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const bodyResult = await readJsonWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = patchPrefsSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const { endpoint, ...prefs } = parsed.data;
  const updated = await prisma.pushSubscription.updateMany({
    where: {
      endpoint,
      // Authenticated callers may manage their own or anonymous rows;
      // anonymous callers may only manage anonymous rows. Never another user's row.
      ...(user?.id ? { OR: [{ userId: user.id }, { userId: null }] } : { userId: null }),
    },
    data: prefs,
  });

  return NextResponse.json({ ok: true, updated: updated.count });
}

export async function DELETE(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const user = await getOptionalSessionUser();
  const rl = await checkDistributedRateLimit(rateLimitKey(request, user?.id), 20);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const bodyResult = await readJsonWithLimit(request, 8_192);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = unsubscribeSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  await prisma.pushSubscription.deleteMany({
    where: {
      endpoint: parsed.data.endpoint,
      // Authenticated callers may unsubscribe their own or anonymous rows;
      // anonymous callers may only unsubscribe anonymous rows. Never another user's row.
      ...(user?.id ? { OR: [{ userId: user.id }, { userId: null }] } : { userId: null }),
    },
  });

  return NextResponse.json({ ok: true });
}
