import { getMaterialsFeatureFlags } from "@/server/materials/policy";

export interface ProductionFeatureControls {
  sourceIngestionEnabled: boolean;
  restrictedSourcePublicationEnabled: boolean;
  pdfDownloadEnabled: boolean;
  ocrProcessingEnabled: boolean;
  geminiProcessingEnabled: boolean;
  communityUploadsEnabled: boolean;
  communityDownloadsEnabled: boolean;
  publicRegistrationEnabled: boolean;
  webPushEnabled: boolean;
}

/**
 * Fail-closed server-side feature controls for high-risk ingestion,
 * external AI, PDF/OCR processing, community materials, and registration.
 */
export function getProductionFeatureControls(
  env: Record<string, string | undefined> = process.env
): ProductionFeatureControls {
  const materials = getMaterialsFeatureFlags(env);
  const sourceIngestionEnabled = env.SOURCE_INGESTION_ENABLED === "true";
  const pdfDownloadEnabled =
    sourceIngestionEnabled && env.PDF_DOWNLOAD_ENABLED === "true";

  return {
    sourceIngestionEnabled,
    restrictedSourcePublicationEnabled:
      env.RESTRICTED_SOURCE_PUBLICATION_ENABLED === "true",
    pdfDownloadEnabled,
    ocrProcessingEnabled:
      pdfDownloadEnabled && env.OCR_PROCESSING_ENABLED === "true",
    geminiProcessingEnabled:
      pdfDownloadEnabled && env.GEMINI_PROCESSING_ENABLED === "true",
    communityUploadsEnabled: materials.uploadsEnabled,
    communityDownloadsEnabled: materials.downloadsEnabled,
    // Fail-closed: public registration stays OFF unless explicitly enabled.
    publicRegistrationEnabled: env.PUBLIC_REGISTRATION_ENABLED === "true",
    webPushEnabled:
      env.WEB_PUSH_ENABLED === "true" &&
      Boolean(env.VAPID_PUBLIC_KEY?.trim() && env.VAPID_PRIVATE_KEY?.trim()),
  };
}
