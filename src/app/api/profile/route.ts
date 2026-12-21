import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  deleteUserAccount,
  getCurrentCandidateProfile,
  upsertCandidateProfileForUser,
} from "@/lib/dal";
import { isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin, readJsonWithLimit } from "@/lib/security";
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
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(`profile:${session.user.id}`, 20);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured in this environment." },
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

  const parsed = profileUpdateSchema.safeParse(bodyResult.data);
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

export async function DELETE(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(`profile:delete:${session.user.id}`, 5);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured in this environment." },
      { status: 503 }
    );
  }

  const result = await deleteUserAccount(session.user.id);
  return NextResponse.json({ ok: true, ...result });
}
