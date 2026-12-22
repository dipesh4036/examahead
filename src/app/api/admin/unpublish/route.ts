import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getAdminEmails, isDatabaseConfigured } from "@/lib/env";
import { logEvent } from "@/lib/logger";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";

const unpublishSchema = z.object({
  action: z.enum(["unpublish", "republish"]),
  recruitmentId: z.string().min(1),
  reason: z.string().trim().min(5).max(400),
});

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(`admin:unpublish:${session.user.id}`, 15);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const adminEmails = getAdminEmails();
  const isEmailAdmin =
    session.user.email !== null &&
    adminEmails.includes((session.user.email ?? "").toLowerCase());

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured in this environment." },
      { status: 503 }
    );
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, email: true },
  });

  if (dbUser?.role !== "admin" && !isEmailAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const bodyResult = await readJsonWithLimit(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = unpublishSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { action, recruitmentId, reason } = parsed.data;

  const existing = await prisma.recruitment.findUnique({
    where: { id: recruitmentId },
    select: { id: true, slug: true, fieldEvidenceJson: true },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Recruitment not found" },
      { status: 404 }
    );
  }

  const baseEvidence: Record<string, unknown> =
    existing.fieldEvidenceJson &&
    typeof existing.fieldEvidenceJson === "object" &&
    !Array.isArray(existing.fieldEvidenceJson)
      ? { ...(existing.fieldEvidenceJson as Record<string, unknown>) }
      : {};

  baseEvidence._unpublish = {
    unpublished: action === "unpublish",
    reason,
    updatedAt: new Date().toISOString(),
    actorUserId: session.user.id,
  };

  await prisma.recruitment.update({
    where: { id: existing.id },
    data: {
      fieldEvidenceJson: baseEvidence as Prisma.InputJsonValue,
    },
  });

  logEvent("info", "admin.content.unpublish_toggled", {
    recruitmentId: existing.id,
    slug: existing.slug,
    action,
    actorUserId: session.user.id,
  });

  return NextResponse.json({
    ok: true,
    recruitmentId: existing.id,
    unpublished: action === "unpublish",
  });
}
