import { describe, expect, test } from "bun:test";
import corpus from "@/server/validation/real-notice-corpus.json";
import { classifyItemKind } from "@/server/sources/adapters";
import {
  deduplicateDiscoveredItems,
  normalizeAdNumber,
} from "@/server/ingestion/pipeline";

interface RealCorpusItem {
  id: string;
  sourceCode: string;
  authorityCode: string;
  retrievedAtUtc: string;
  listingUrl: string;
  pdfUrl: string | null;
  pdfSha256: string | null;
  pdfBytes: number | null;
  rawTitle: string;
  rawAdNumber: string | null;
  htmlDeadlineText: string | null;
  publishedAtIso: string | null;
  baselineClassifierKind: "recruitment" | "corrigendum" | "update";
  expectedKind: "recruitment" | "corrigendum" | "update";
  expectedAdNumber: string | null;
  expectedDeadlineIso: string | null;
}

const REAL_CORPUS = corpus as RealCorpusItem[];

describe("Phase 12 Real Government Notice Corpus Benchmark (51 official items)", () => {
  test("achieves 100% classification accuracy and 0% false-open rate across all 51 real portal items", () => {
    let correct = 0;
    let falseOpen = 0;
    let missedRecruitment = 0;

    for (const item of REAL_CORPUS) {
      const actualKind = classifyItemKind(item.rawTitle);
      if (actualKind === item.expectedKind) {
        correct += 1;
      } else {
        if (actualKind === "recruitment" && item.expectedKind !== "recruitment") {
          falseOpen += 1;
        }
        if (actualKind !== "recruitment" && item.expectedKind === "recruitment") {
          missedRecruitment += 1;
        }
      }
    }

    expect(REAL_CORPUS.length).toBe(51);
    expect(falseOpen).toBe(0);
    expect(missedRecruitment).toBe(0);
    expect(correct).toBe(51);
  });

  test("normalizes advertisement numbers deterministically across OJAS, GPSC, GPSC_OJAS, GSSSB, GPSSB", () => {
    for (const item of REAL_CORPUS) {
      expect(normalizeAdNumber(item.rawAdNumber)).toBe(item.expectedAdNumber);
    }
  });

  test("deduplicates cross-portal OJAS + GSSSB recruitments (456/2026-27, 466/2026-27) without merging distinct corrigenda", () => {
    const ojas466 = REAL_CORPUS.find((i) => i.id === "real-02")!;
    const gsssb466Rec = REAL_CORPUS.find((i) => i.id === "real-39")!;
    const gsssb466Corr = REAL_CORPUS.find((i) => i.id === "real-29")!;

    const deduped = deduplicateDiscoveredItems([
      {
        sourceCode: "OJAS",
        authorityCode: "GSSSB",
        title: ojas466.rawTitle,
        adNumber: ojas466.rawAdNumber,
        listingUrl: ojas466.listingUrl,
        pdfUrl: ojas466.pdfUrl,
        htmlDeadlineText: ojas466.htmlDeadlineText,
        publishedAtIso: ojas466.publishedAtIso,
        discoveredAtIso: ojas466.retrievedAtUtc,
        kind: classifyItemKind(ojas466.rawTitle),
      },
      {
        sourceCode: "GSSSB",
        authorityCode: "GSSSB",
        title: gsssb466Rec.rawTitle,
        adNumber: gsssb466Rec.rawAdNumber,
        listingUrl: gsssb466Rec.listingUrl,
        pdfUrl: gsssb466Rec.pdfUrl,
        htmlDeadlineText: gsssb466Rec.htmlDeadlineText,
        publishedAtIso: gsssb466Rec.publishedAtIso,
        discoveredAtIso: gsssb466Rec.retrievedAtUtc,
        kind: classifyItemKind(gsssb466Rec.rawTitle),
      },
      {
        sourceCode: "GSSSB",
        authorityCode: "GSSSB",
        title: gsssb466Corr.rawTitle,
        adNumber: gsssb466Corr.rawAdNumber,
        listingUrl: gsssb466Corr.listingUrl,
        pdfUrl: gsssb466Corr.pdfUrl,
        htmlDeadlineText: gsssb466Corr.htmlDeadlineText,
        publishedAtIso: gsssb466Corr.publishedAtIso,
        discoveredAtIso: gsssb466Corr.retrievedAtUtc,
        kind: classifyItemKind(gsssb466Corr.rawTitle),
      },
    ]);

    // 2 items: 1 merged recruitment (with OJAS deadline preserved) + 1 separate corrigendum
    expect(deduped).toHaveLength(2);
    const rec = deduped.find((d) => d.kind === "recruitment");
    const corr = deduped.find((d) => d.kind === "corrigendum");
    expect(rec?.adNumber).toBe("466/2026-27");
    expect(rec?.htmlDeadlineText).toBe("2026-12-28");
    expect(corr?.adNumber).toBe("466/2026-27");
  });
});
