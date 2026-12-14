import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";

const toggleProgressSchema = z.object({
  topicId: z.string().min(1).max(128),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const rows = await prisma.topicProgress.findMany({
    where: { userId: session.user.id, completed: true },
    select: { topicId: true },
  });

  return NextResponse.json({
    completedTopicIds: rows.map((r) => r.topicId),
  });
}

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = await checkDistributedRateLimit(`progress:${session.user.id}`, 45);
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
  const parsed = toggleProgressSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const userId = session.user.id;
  const { topicId } = parsed.data;

  const existing = await prisma.topicProgress.findUnique({
    where: { userId_topicId: { userId, topicId } },
  });

  if (existing) {
    const updated = await prisma.topicProgress.update({
      where: { id: existing.id },
      data: { completed: !existing.completed },
    });
    return NextResponse.json({ completed: updated.completed });
  }

  const topicExists = await prisma.topic.findUnique({
    where: { id: topicId },
    select: { id: true },
  });
  if (!topicExists) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  }

  await prisma.topicProgress.create({
    data: { userId, topicId, completed: true },
  });
  return NextResponse.json({ completed: true });
}
