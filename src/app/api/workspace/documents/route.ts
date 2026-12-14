import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";

const upsertDocumentSchema = z.object({
  id: z.string().optional(),
  category: z.string().min(1).max(60),
  title: z.string().min(1).max(200),
  status: z.enum(["ready", "needs_renewal", "missing"]),
  expiryDateIso: z.string().nullable().optional(),
  note: z.string().max(500).optional().default(""),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const items = await prisma.documentChecklist.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = await checkDistributedRateLimit(`docs:${session.user.id}`, 30);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const bodyResult = await readJsonWithLimit(request, 32_768);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }
  const parsed = upsertDocumentSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const userId = session.user.id;
  if (parsed.data.id) {
    const existing = await prisma.documentChecklist.findFirst({
      where: { id: parsed.data.id, userId },
    });
    if (existing) {
      const updated = await prisma.documentChecklist.update({
        where: { id: existing.id },
        data: {
          category: parsed.data.category,
          title: parsed.data.title,
          status: parsed.data.status,
          expiryDateIso: parsed.data.expiryDateIso ?? null,
          note: parsed.data.note,
        },
      });
      return NextResponse.json({ item: updated });
    }
  }

  const created = await prisma.documentChecklist.create({
    data: {
      userId,
      category: parsed.data.category,
      title: parsed.data.title,
      status: parsed.data.status,
      expiryDateIso: parsed.data.expiryDateIso ?? null,
      note: parsed.data.note,
    },
  });
  return NextResponse.json({ item: created });
}

export async function DELETE(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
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

  const deleted = await prisma.documentChecklist.deleteMany({
    where: { id, userId: session.user.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
