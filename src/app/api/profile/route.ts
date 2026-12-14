import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getCurrentCandidateProfile,
  upsertCandidateProfileForUser,
} from "@/lib/dal";
import { isDatabaseConfigured } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { profileUpdateSchema } from "@/features/onboarding/schema";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured in this environment." },
      { status: 503 }
    );
  }

  const profile = await getCurrentCandidateProfile(session.user.id);
  return NextResponse.json({ profile });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`profile:${session.user.id}`, 20);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured in this environment." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const profile = await upsertCandidateProfileForUser(
    session.user.id,
    parsed.data
  );
  return NextResponse.json({ ok: true, profile });
}
