import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { upsertCandidateProfileForUser } from "@/lib/dal";
import { isDatabaseConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";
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

  if (!getProductionFeatureControls().publicRegistrationEnabled) {
    return NextResponse.json(
      { error: "Public registration is currently disabled." },
      { status: 503 }
    );
  }

  const bodyResult = await readJsonWithLimit(request, 65_536);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = onboardingSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  await upsertCandidateProfileForUser(session.user.id, parsed.data);
  return NextResponse.json({ ok: true });
}
