import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";

const toggleBookmarkSchema = z.object({
  resourceType: z.enum(["job", "update", "syllabus", "paper", "tracked_exam"]),
  resourceId: z.string().min(1).max(128),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const [savedResources, trackedExams] = await Promise.all([
    prisma.savedResource.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.trackedExam.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    jobIds: savedResources
      .filter((r) => r.resourceType === "job")
      .map((r) => r.resourceId),
    updateIds: savedResources
      .filter((r) => r.resourceType === "update")
      .map((r) => r.resourceId),
    resourceIds: savedResources
      .filter((r) => r.resourceType === "syllabus" || r.resourceType === "paper")
      .map((r) => r.resourceId),
    trackedExamIds: trackedExams.map((t) => t.recruitmentId),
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
  const rl = await checkDistributedRateLimit(`bookmarks:${session.user.id}`, 45);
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
  const parsed = toggleBookmarkSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const { resourceType, resourceId } = parsed.data;
  const userId = session.user.id;

  if (resourceType === "tracked_exam") {
    const existing = await prisma.trackedExam.findUnique({
      where: { userId_recruitmentId: { userId, recruitmentId: resourceId } },
    });
    if (existing) {
      await prisma.trackedExam.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false });
    }
    const recruitmentExists = await prisma.recruitment.findUnique({
      where: { id: resourceId },
      select: { id: true },
    });
    if (!recruitmentExists) {
      return NextResponse.json({ error: "Recruitment not found" }, { status: 404 });
    }
    await prisma.trackedExam.create({
      data: { userId, recruitmentId: resourceId },
    });
    return NextResponse.json({ saved: true });
  }

  const existing = await prisma.savedResource.findUnique({
    where: {
      userId_resourceType_resourceId: { userId, resourceType, resourceId },
    },
  });
  if (existing) {
    await prisma.savedResource.delete({ where: { id: existing.id } });
    return NextResponse.json({ saved: false });
  }

  await prisma.savedResource.create({
    data: { userId, resourceType, resourceId },
  });
  return NextResponse.json({ saved: true });
}
