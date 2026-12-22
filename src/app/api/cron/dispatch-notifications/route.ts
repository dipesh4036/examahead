import { NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/server/materials/cron-auth";
import { dispatchNotificationQueueBatch } from "@/server/notifications/web-push";

export const maxDuration = 60;

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
} as const;

async function handleDispatch(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const result = await dispatchNotificationQueueBatch({ maxEvents: 10 });
  return NextResponse.json({ ok: true, result }, { headers: NO_STORE_HEADERS });
}

export async function GET(request: Request) {
  return handleDispatch(request);
}

export async function POST(request: Request) {
  return handleDispatch(request);
}
