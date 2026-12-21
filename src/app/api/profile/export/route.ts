import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { exportUserPersonalData } from "@/lib/dal";
import { isDatabaseConfigured } from "@/lib/env";
import { checkDistributedRateLimit } from "@/lib/rate-limit";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(`profile:export:${session.user.id}`, 10);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured in this environment." },
      { status: 503 }
    );
  }

  const payload = await exportUserPersonalData(session.user.id);
  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="examahead-personal-data.json"',
      "Cache-Control": "no-store",
    },
  });
}
