import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";

const patchNotificationSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("mark_all_read") }),
  z.object({
    action: z.literal("mark_read"),
    id: z.string().min(1),
    unread: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("update_prefs"),
    prefs: z.object({
      appDeadlines: z.boolean().optional(),
      feeDeadlines: z.boolean().optional(),
      admitCards: z.boolean().optional(),
      results: z.boolean().optional(),
      corrigenda: z.boolean().optional(),
      examSchedules: z.boolean().optional(),
    }),
  }),
]);

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const [notifications, preferences] = await Promise.all([
    prisma.userNotification.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.notificationPreference.findUnique({
      where: { userId: session.user.id },
    }),
  ]);

  return NextResponse.json({ notifications, preferences });
}

export async function PATCH(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = await checkDistributedRateLimit(`notif:${session.user.id}`, 45);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const bodyResult = await readJsonWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }
  const parsed = patchNotificationSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const userId = session.user.id;

  if (parsed.data.action === "mark_all_read") {
    await prisma.userNotification.updateMany({
      where: { userId, unread: true },
      data: { unread: false },
    });
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "mark_read") {
    await prisma.userNotification.updateMany({
      where: { id: parsed.data.id, userId },
      data: { unread: parsed.data.unread ?? false },
    });
    return NextResponse.json({ ok: true });
  }

  const prefs = await prisma.notificationPreference.upsert({
    where: { userId },
    create: { userId, ...parsed.data.prefs },
    update: parsed.data.prefs,
  });
  return NextResponse.json({ preferences: prefs });
}
