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
  auth: z.string().min(8).max(256).optional(),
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
  auth: z.string().min(8).max(256).optional(),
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

  const existingSub = await prisma.pushSubscription.findUnique({
    where: { endpoint: parsed.data.endpoint },
    select: { userId: true },
  });
  if (existingSub?.userId && existingSub.userId !== user?.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const saved = await prisma.pushSubscription.upsert({
    where: { endpoint: parsed.data.endpoint },
    create: {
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
    update: {
      userId: user?.id ?? undefined,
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

  const { endpoint, auth: subAuth, ...prefs } = parsed.data;
  if (!user?.id && !subAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const updated = await prisma.pushSubscription.updateMany({
    where: user?.id
      ? { endpoint, OR: [{ userId: user.id }, { userId: null }] }
      : { endpoint, userId: null, auth: subAuth },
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

  if (!user?.id && !parsed.data.auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await prisma.pushSubscription.deleteMany({
    where: user?.id
      ? { endpoint: parsed.data.endpoint, OR: [{ userId: user.id }, { userId: null }] }
      : { endpoint: parsed.data.endpoint, userId: null, auth: parsed.data.auth },
  });

  return NextResponse.json({ ok: true });
}
