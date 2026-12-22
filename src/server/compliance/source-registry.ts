import type { SourceCode } from "@/server/sources/types";
import { getProductionFeatureControls } from "@/lib/feature-controls";

export type CompliancePermission =
  | "ALLOWED"
  | "RESTRICTED"
  | "PERMISSION_REQUIRED"
  | "UNVERIFIED";

export interface SourceComplianceEntry {
  sourceCode: SourceCode;
  sourceName: string;
  officialDomain: string;
  policyUrl: string | null;
  lastReviewedDate: string;
  automatedAccessPermission: CompliancePermission;
  reproductionPermission: CompliancePermission;
  pdfProcessingPermission: CompliancePermission;
  commercialUsagePermission: CompliancePermission;
  hyperlinkingPermission: CompliancePermission;
  evidenceAndRestrictions: string;
}

export const GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY: Record<
  SourceCode,
  SourceComplianceEntry
> = {
  GPSC: {
    sourceCode: "GPSC",
    sourceName: "Gujarat Public Service Commission",
    officialDomain: "gpsc.gujarat.gov.in",
    policyUrl: "https://gpsc.gujarat.gov.in/Policies",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "PERMISSION_REQUIRED",
    reproductionPermission: "RESTRICTED",
    pdfProcessingPermission: "RESTRICTED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "ALLOWED",
    evidenceAndRestrictions:
      "GPSC Policies explicitly prohibit copying, modifying, downloading, publishing, republishing, or commercial distribution without prior explicit permission. Direct hyperlinking is permitted with notice to ps2sec-gpsc-ahd@gujarat.gov.in. /robots.txt returned HTTP 404.",
  },
  OJAS: {
    sourceCode: "OJAS",
    sourceName: "OJAS Gujarat",
    officialDomain: "ojas.gujarat.gov.in",
    policyUrl: "https://ojas.gujarat.gov.in/",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "UNVERIFIED",
    reproductionPermission: "UNVERIFIED",
    pdfProcessingPermission: "UNVERIFIED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "UNVERIFIED",
    evidenceAndRestrictions:
      "No explicit machine-readable reuse license or public API terms verified on ojas.gujarat.gov.in; /robots.txt returned HTTP 404. Automated scraping and PDF redistribution remain disabled until written permission is confirmed.",
  },
  GPSC_OJAS: {
    sourceCode: "GPSC_OJAS",
    sourceName: "GPSC OJAS Portal",
    officialDomain: "gpsc-ojas.gujarat.gov.in",
    policyUrl: "https://gpsc.gujarat.gov.in/Policies",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "PERMISSION_REQUIRED",
    reproductionPermission: "RESTRICTED",
    pdfProcessingPermission: "RESTRICTED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "ALLOWED",
    evidenceAndRestrictions:
      "Governed by GPSC policies prohibiting reproduction, downloading, and redistribution without prior written permission. /robots.txt served an HTML fallback page.",
  },
  GSSSB: {
    sourceCode: "GSSSB",
    sourceName: "Gujarat Subordinate Service Selection Board",
    officialDomain: "gsssb.gujarat.gov.in",
    policyUrl: "https://gsssb.gujarat.gov.in/",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "UNVERIFIED",
    reproductionPermission: "UNVERIFIED",
    pdfProcessingPermission: "UNVERIFIED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "UNVERIFIED",
    evidenceAndRestrictions:
      "No explicit public API or automated scraping permission found; /robots.txt served an HTML page. Disabled pending policy/permission verification.",
  },
  GPSSB: {
    sourceCode: "GPSSB",
    sourceName: "Gujarat Panchayat Service Selection Board",
    officialDomain: "gpssb.gujarat.gov.in",
    policyUrl: "https://gpssb.gujarat.gov.in/",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "UNVERIFIED",
    reproductionPermission: "UNVERIFIED",
    pdfProcessingPermission: "UNVERIFIED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "UNVERIFIED",
    evidenceAndRestrictions:
      "No explicit automated access or PDF reproduction permission verified; /robots.txt returned HTML fallback. Disabled pending verification.",
  },
  GHC: {
    sourceCode: "GHC",
    sourceName: "High Court of Gujarat",
    officialDomain: "hc-ojas.gujarat.gov.in",
    policyUrl: "https://hc-ojas.gujarat.gov.in/",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "UNVERIFIED",
    reproductionPermission: "UNVERIFIED",
    pdfProcessingPermission: "UNVERIFIED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "UNVERIFIED",
    evidenceAndRestrictions:
      "HC-OJAS portal; /robots.txt returned HTTP 404. Judicial/recruitment portal terms require explicit verification before automated ingestion.",
  },
  GPRB: {
    sourceCode: "GPRB",
    sourceName: "Gujarat Police Recruitment Board",
    officialDomain: "lrdgujarat2021.in",
    policyUrl: "https://lrdgujarat2021.in/",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "RESTRICTED",
    reproductionPermission: "UNVERIFIED",
    pdfProcessingPermission: "RESTRICTED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "UNVERIFIED",
    evidenceAndRestrictions:
      "TLS certificate verification failed (expired certificate on lrdgujarat2021.in as of 2026-12-21). Never bypass TLS errors; automated access disabled.",
  },
  SEB: {
    sourceCode: "SEB",
    sourceName: "State Examination Board",
    officialDomain: "sebexam.org",
    policyUrl: "https://sebexam.org/",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "RESTRICTED",
    reproductionPermission: "UNVERIFIED",
    pdfProcessingPermission: "RESTRICTED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "UNVERIFIED",
    evidenceAndRestrictions:
      "TLS chain verification failed (unable to get local issuer certificate on sebexam.org as of 2026-12-21). Never bypass TLS errors; automated access disabled.",
  },
  GSRTC: {
    sourceCode: "GSRTC",
    sourceName: "Gujarat State Road Transport Corporation",
    officialDomain: "gsrtc.in",
    policyUrl: "https://gsrtc.in/",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "UNVERIFIED",
    reproductionPermission: "UNVERIFIED",
    pdfProcessingPermission: "UNVERIFIED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "UNVERIFIED",
    evidenceAndRestrictions:
      "/robots.txt returned an HTML meta-redirect page; no explicit automated access or redistribution permission verified.",
  },
  MUNICIPAL: {
    sourceCode: "MUNICIPAL",
    sourceName: "Gujarat Municipal Corporations",
    officialDomain: "ahmedabadcity.gov.in",
    policyUrl: "https://ahmedabadcity.gov.in/",
    lastReviewedDate: "2026-12-21",
    automatedAccessPermission: "RESTRICTED",
    reproductionPermission: "UNVERIFIED",
    pdfProcessingPermission: "RESTRICTED",
    commercialUsagePermission: "RESTRICTED",
    hyperlinkingPermission: "UNVERIFIED",
    evidenceAndRestrictions:
      "TLS handshake failed with UNSAFE_LEGACY_RENEGOTIATION_DISABLED on ahmedabadcity.gov.in. Never weaken TLS security settings; automated access disabled.",
  },
};

export function getSourceComplianceEntry(
  sourceCode: string
): SourceComplianceEntry | null {
  const key = sourceCode.toUpperCase() as SourceCode;
  return GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY[key] ?? null;
}

export function isAutomatedIngestionAllowed(
  sourceCode: SourceCode,
  env: Record<string, string | undefined> = process.env
): boolean {
  const controls = getProductionFeatureControls(env);
  if (!controls.sourceIngestionEnabled) return false;
  const entry = GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY[sourceCode];
  return entry?.automatedAccessPermission === "ALLOWED";
}

export function isPdfProcessingAllowed(
  sourceCode: SourceCode,
  env: Record<string, string | undefined> = process.env
): boolean {
  const controls = getProductionFeatureControls(env);
  if (!controls.pdfDownloadEnabled) return false;
  const entry = GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY[sourceCode];
  return entry?.pdfProcessingPermission === "ALLOWED";
}

export function isGeminiProcessingAllowedForSource(
  sourceCode: SourceCode,
  env: Record<string, string | undefined> = process.env
): boolean {
  const controls = getProductionFeatureControls(env);
  if (!controls.geminiProcessingEnabled) return false;
  const entry = GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY[sourceCode];
  return (
    entry?.pdfProcessingPermission === "ALLOWED" &&
    entry?.reproductionPermission === "ALLOWED"
  );
}

export function isSourceHyperlinkAllowed(
  authorityOrSourceCode: string
): boolean {
  const entry = getSourceComplianceEntry(authorityOrSourceCode);
  return entry?.hyperlinkingPermission === "ALLOWED";
}

export function isSourceContentReproductionAllowed(
  authorityOrSourceCode: string,
  env: Record<string, string | undefined> = process.env
): boolean {
  const controls = getProductionFeatureControls(env);
  if (controls.restrictedSourcePublicationEnabled) return true;
  const entry = getSourceComplianceEntry(authorityOrSourceCode);
  return entry?.reproductionPermission === "ALLOWED";
}

export function isSourceAllowedForPublicPublication(
  authorityOrSourceCode: string,
  env: Record<string, string | undefined> = process.env
): boolean {
  return isSourceContentReproductionAllowed(authorityOrSourceCode, env);
}

export function isSourceRestrictedFromPublicApi(
  authorityOrSourceCode: string,
  env: Record<string, string | undefined> = process.env
): boolean {
  const controls = getProductionFeatureControls(env);
  if (controls.restrictedSourcePublicationEnabled) return false;
  const entry = getSourceComplianceEntry(authorityOrSourceCode);
  return entry === null || entry.reproductionPermission !== "ALLOWED";
}
