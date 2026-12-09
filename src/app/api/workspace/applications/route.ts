import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";

const upsertAppSchema = z.object({
  recruitmentId: z.string().min(1),
  stage: z.string().min(1).max(40),
  appliedDateIso: z.string().nullable().optional(),
  notes: z.string().max(1000).optional().default(""),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const items = await prisma.userApplication.findMany({
    where: { userId: session.user.id },
    include: { history: { orderBy: { createdAt: "desc" } } },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = upsertAppSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const app = await prisma.userApplication.upsert({
    where: {
      userId_recruitmentId: {
        userId: session.user.id,
        recruitmentId: parsed.data.recruitmentId,
      },
    },
    create: {
      userId: session.user.id,
      recruitmentId: parsed.data.recruitmentId,
      stage: parsed.data.stage,
      appliedDateIso: parsed.data.appliedDateIso ?? null,
      notes: parsed.data.notes,
      history: {
        create: {
          stage: parsed.data.stage,
          dateIso: new Date().toISOString().slice(0, 10),
          note: "Created application record",
        },
      },
    },
    update: {
      stage: parsed.data.stage,
      appliedDateIso: parsed.data.appliedDateIso ?? undefined,
      notes: parsed.data.notes,
      history: {
        create: {
          stage: parsed.data.stage,
          dateIso: new Date().toISOString().slice(0, 10),
          note: `Updated stage to ${parsed.data.stage}`,
        },
      },
    },
  });

  return NextResponse.json({ ok: true, application: app });
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  // Strict user-level ownership check
  const deleted = await prisma.userApplication.deleteMany({
    where: { id, userId: session.user.id },
  });

  if (deleted.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
