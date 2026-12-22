import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { enforceSameOrigin } from "@/lib/security";
import { queueWorkspaceRemindersForUser } from "@/server/notifications/workspace-reminders";

export async function POST(request: Request) {
  if (!enforceSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(
    `reminders:${session.user.id}`,
    30
  );
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured" },
      { status: 503 }
    );
  }

  const result = await queueWorkspaceRemindersForUser(session.user.id);
  return NextResponse.json(result);
}
