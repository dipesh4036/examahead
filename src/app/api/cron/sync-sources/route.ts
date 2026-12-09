import { NextResponse } from "next/server";
import { runIngestionBatch } from "@/server/ingestion/pipeline";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const report = await runIngestionBatch({ maxItemsPerSource: 10 });
  return NextResponse.json({ ok: true, report });
}
