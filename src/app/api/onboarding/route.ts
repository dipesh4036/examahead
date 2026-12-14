import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { upsertCandidateProfileForUser } from "@/lib/dal";
import { isDatabaseConfigured } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { onboardingSchema } from "@/features/onboarding/schema";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`onboarding:${session.user.id}`, 10);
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

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  await upsertCandidateProfileForUser(session.user.id, parsed.data);
  return NextResponse.json({ ok: true });
}
