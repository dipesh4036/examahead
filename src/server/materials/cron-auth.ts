import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/env";
import { runMaterialsCleanupBatch } from "@/server/materials/cleanup";
import { resolveProductionStorage } from "@/server/materials/service";

const CRON_HEADERS = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export function isAuthorizedCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  if (!secret || !authHeader) return false;
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function handleCleanupMaterialsCron(request: Request) {
  if (!process.env.CRON_SECRET?.trim()) {
    return NextResponse.json(
      { error: "CRON_UNCONFIGURED" },
      { status: 503, headers: CRON_HEADERS }
    );
  }
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json(
      { error: "UNAUTHORIZED" },
      { status: 401, headers: CRON_HEADERS }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_UNCONFIGURED" },
      { status: 503, headers: CRON_HEADERS }
    );
  }

  try {
    const storage = resolveProductionStorage();
    const summary = await runMaterialsCleanupBatch({
      storage,
      workerId: `cron-${crypto.randomUUID().slice(0, 8)}`,
    });
    return NextResponse.json(
      { ok: true, storageConfigured: Boolean(storage), summary },
      { status: 200, headers: CRON_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "CLEANUP_BATCH_FAILED" },
      { status: 500, headers: CRON_HEADERS }
    );
  }
}
