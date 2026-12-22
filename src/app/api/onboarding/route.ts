import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { upsertCandidateProfileForUser } from "@/lib/dal";
import { isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit, sanitizeCallbackUrl } from "@/lib/security";
import { onboardingSchema } from "@/features/onboarding/schema";

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(`onboarding:${session.user.id}`, 10);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured in this environment." },
      { status: 503 }
    );
  }

  // NOTE: publicRegistrationEnabled is intentionally NOT checked here.
  // Onboarding is profile completion for an already-authenticated account.

  const bodyResult = await readJsonWithLimit(request, 65_536);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const payload =
    bodyResult.data && typeof bodyResult.data === "object" && !Array.isArray(bodyResult.data)
      ? (bodyResult.data as Record<string, unknown>)
      : null;
  if (!payload) {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const rawCallbackUrl =
    typeof payload.callbackUrl === "string" ? payload.callbackUrl : undefined;
  const candidate = Object.fromEntries(
    Object.entries(payload).filter(([key]) => key !== "callbackUrl")
  );

  const parsed = onboardingSchema.safeParse(candidate);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  await upsertCandidateProfileForUser(session.user.id, parsed.data);
  return NextResponse.json({
    ok: true,
    redirectTo: sanitizeCallbackUrl(rawCallbackUrl, "/dashboard"),
  });
}
