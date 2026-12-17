import { handleCleanupMaterialsCron } from "@/server/materials/cron-auth";

export async function GET(request: Request) {
  return handleCleanupMaterialsCron(request);
}
