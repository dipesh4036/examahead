import { NextResponse } from "next/server";
import { runIngestionBatch } from "@/server/ingestion/pipeline";
import { isAuthorizedCronRequest } from "@/server/materials/cron-auth";
import { dispatchNotificationQueueBatch } from "@/server/notifications/web-push";

export const maxDuration = 60;

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
} as const;

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const report = await runIngestionBatch({ maxItemsPerSource: 10 });
  const pushReport = await dispatchNotificationQueueBatch({ maxEvents: 10 });
  const healthy =
    !report.skippedOverlap &&
    report.sourcesSucceeded > 0 &&
    report.errors.length === 0;
  const status =
    report.sourcesAttempted > 0 && report.sourcesSucceeded === 0 ? 503 : 200;

  return NextResponse.json(
    { ok: healthy, report, pushReport },
    { status, headers: NO_STORE_HEADERS }
  );
}
