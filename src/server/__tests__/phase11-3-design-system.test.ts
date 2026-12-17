import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "bun:test";
import { SEMANTIC_TOKENS } from "@/config/design-tokens";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseCssBlock(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`));
  if (!match) throw new Error(`Missing CSS block for ${selector}`);
  const out: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const m = line.match(/^\s*(--[a-z0-9-]+)\s*:\s*([^;]+);/i);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

describe("Phase 12.2.2 Deep Teal design token sync & WCAG 2.2 AA contrast", () => {
  it("keeps src/config/design-tokens.ts and src/app/globals.css 100% synchronized", () => {
    const css = readFileSync(
      path.join(process.cwd(), "src/app/globals.css"),
      "utf8"
    );
    const rootVars = parseCssBlock(css, ":root");
    const darkVars = parseCssBlock(css, ".dark");

    const checkPairs = (
      vars: Record<string, string>,
      tokens: Record<string, string>
    ) => {
      const mapping: Array<[string, string]> = [
        ["--background", tokens.background],
        ["--foreground", tokens.foreground],
        ["--card", tokens.card],
        ["--card-foreground", tokens.cardForeground],
        ["--primary", tokens.primary],
        ["--primary-foreground", tokens.primaryForeground],
        ["--primary-hover", tokens.primaryHover],
        ["--brand-gradient-start", tokens.brandGradientStart],
        ["--brand-gradient-end", tokens.brandGradientEnd],
        ["--brand-gradient-foreground", tokens.brandGradientForeground],
        ["--muted-foreground", tokens.mutedForeground],
        ["--secondary-meta", tokens.secondaryMeta],
        ["--brass", tokens.brass],
        ["--brass-text", tokens.brassText],
        ["--link", tokens.link],
        ["--border", tokens.border],
        ["--control-border", tokens.controlBorder],
        ["--success", tokens.success],
        ["--success-foreground", tokens.successForeground],
        ["--warning", tokens.warning],
        ["--warning-foreground", tokens.warningForeground],
        ["--danger", tokens.danger],
        ["--danger-foreground", tokens.dangerForeground],
        ["--info", tokens.info],
        ["--info-foreground", tokens.infoForeground],
      ];
      for (const [cssVar, expectedHex] of mapping) {
        expect(vars[cssVar]?.toLowerCase()).toBe(expectedHex.toLowerCase());
      }
    };

    checkPairs(rootVars, SEMANTIC_TOKENS.light);
    checkPairs(darkVars, SEMANTIC_TOKENS.dark);
  });

  it("meets WCAG 2.2 AA contrast (>= 4.5:1 text, >= 3:1 UI boundaries) in light and dark modes", () => {
    for (const [mode, t] of [
      ["light", SEMANTIC_TOKENS.light],
      ["dark", SEMANTIC_TOKENS.dark],
    ] as const) {
      expect(contrastRatio(t.foreground, t.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.cardForeground, t.card)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.mutedForeground, t.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.mutedForeground, t.card)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.primaryForeground, t.primary)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.brandGradientForeground, t.brandGradientStart)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.brandGradientForeground, t.brandGradientEnd)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.secondaryMeta, t.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.secondaryMeta, t.card)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.brassText, t.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.brassText, t.card)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.link, t.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.successForeground, t.success)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.warningForeground, t.warning)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.dangerForeground, t.danger)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.infoForeground, t.info)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.destructiveForeground, t.destructive)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.controlBorder, t.card)).toBeGreaterThanOrEqual(3.0);
      expect(mode).toBeTruthy();
    }
  });
});
