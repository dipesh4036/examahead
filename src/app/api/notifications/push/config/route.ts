import { NextResponse } from "next/server";
import { getProductionFeatureControls } from "@/lib/feature-controls";

export async function GET() {
  const controls = getProductionFeatureControls();
  return NextResponse.json(
    {
      enabled: controls.webPushEnabled,
      publicKey: controls.webPushEnabled
        ? process.env.VAPID_PUBLIC_KEY?.trim() ?? null
        : null,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
