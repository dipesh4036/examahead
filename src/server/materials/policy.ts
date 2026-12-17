export const MATERIALS_POLICY = {
  policyVersion: "v1",
  maxFileBytes: 10 * 1024 * 1024, // 10 MiB
  maxDailyAttemptsPerUser: 5,
  maxActiveBytesPerUser: 50 * 1024 * 1024, // 50 MiB
  maxGlobalBytes: 5_000_000_000, // 5 GB decimal headroom under 10 GB Backblaze B2 free tier
  reservationTtlMs: 15 * 60 * 1000, // 15 minutes
  signedPutTtlSeconds: 300, // 5 minutes
  signedGetTtlSeconds: 60, // 60 seconds
  defaultGraceDays: 0, // Immediate access expiry on confirmed completion
  unknownRetentionMaxDays: 180,
  defaultListLimit: 20,
  maxListLimit: 50,
  maxDailyEgressBytes: 500 * 1024 * 1024, // 500 MiB/day conservative egress cap
  maxMonthlyEgressBytes: 10 * 1024 * 1024 * 1024, // 10 GiB/month conservative egress cap
  cleanupBatchSize: 25,
  cleanupRuntimeBudgetMs: 25_000,
  cleanupLeaseTtlMs: 5 * 60 * 1000,
  stagingCleanupSafetyBufferMs: 120_000,
} as const;

export interface MaterialsFeatureFlags {
  enabled: boolean;
  uploadsEnabled: boolean;
  downloadsEnabled: boolean;
}

export function getMaterialsFeatureFlags(
  env: Record<string, string | undefined> = process.env
): MaterialsFeatureFlags {
  const enabled = env.MATERIALS_ENABLED === "true";
  return {
    enabled,
    uploadsEnabled: enabled && env.MATERIALS_UPLOADS_ENABLED === "true",
    downloadsEnabled: enabled && env.MATERIALS_DOWNLOADS_ENABLED === "true",
  };
}
