export type SourceCode =
  | "OJAS"
  | "GPSC"
  | "GPSC_OJAS"
  | "GSSSB"
  | "GPSSB"
  | "GPRB"
  | "GHC"
  | "SEB"
  | "GSRTC"
  | "MUNICIPAL";

export interface RawDiscoveredItem {
  sourceCode: SourceCode;
  adNumber: string | null;
  title: string;
  authorityCode: string;
  listingUrl: string;
  pdfUrl: string | null;
  htmlDeadlineText: string | null;
  publishedAtIso?: string | null;
  kind: "recruitment" | "update" | "corrigendum";
  discoveredAtIso: string;
}

export interface SourceDiscoveryResult {
  sourceCode: SourceCode;
  ok: boolean;
  items: RawDiscoveredItem[];
  blockedByChallenge?: boolean;
  error?: string;
}

export interface SourceAdapter {
  code: SourceCode;
  name: string;
  priority: 1 | 2;
  baseUrl: string;
  discover: () => Promise<SourceDiscoveryResult>;
}
