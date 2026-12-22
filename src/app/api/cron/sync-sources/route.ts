import { NextResponse } from "next/server";
import { runIngestionBatch } from "@/server/ingestion/pipeline";
import { dispatchNotificationQueueBatch } from "@/server/notifications/web-push";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const report = await runIngestionBatch({ maxItemsPerSource: 10 });
  const pushReport = await dispatchNotificationQueueBatch({ maxEvents: 10 });
  const healthy =
    !report.skippedOverlap &&
    report.sourcesSucceeded > 0 &&
    report.errors.length === 0;
  const status =
    report.sourcesAttempted > 0 && report.sourcesSucceeded === 0 ? 503 : 200;

  return NextResponse.json({ ok: healthy, report, pushReport }, { status });
}
