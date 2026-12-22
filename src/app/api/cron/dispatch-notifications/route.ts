import { NextResponse } from "next/server";
import { dispatchNotificationQueueBatch } from "@/server/notifications/web-push";

async function handleDispatch(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await dispatchNotificationQueueBatch({ maxEvents: 10 });
  return NextResponse.json({ ok: true, result });
}

export async function GET(request: Request) {
  return handleDispatch(request);
}

export async function POST(request: Request) {
  return handleDispatch(request);
}
