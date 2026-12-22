#!/usr/bin/env bun
/**
 * Phase 13.10 Playwright + axe-core verification harness.
 *
 * Usage:
 *   bun scripts/verify-phase13-10.mjs [baseUrl]
 *
 * Notes:
 * - Uses local Playwright (no global install, no Docker/VM).
 * - Does NOT start a dev server. Run against an already-running app (main agent after integration).
 * - Captures screenshots to docs/redesign/screenshots/phase-13.10/
 * - Writes JSON report to docs/redesign/13.10/verification-playwright.json
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const BASE_URL = (process.argv[2] || process.env.BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const ROOT = process.cwd();
const REPORT_DIR = path.join(ROOT, "docs/redesign/13.10");
const SCREENSHOT_DIR = path.join(ROOT, "docs/redesign/screenshots/phase-13.10");

const VIEWPORTS = [260, 320, 390, 768, 1024, 1440, 2560];

// Public/auth routes to verify (unauthenticated expectations are asserted in report).
const PAGES = [
  { name: "login", path: "/login", expectRedirectToLogin: false, screenshotAllViewports: true },
  { name: "auth-error", path: "/auth/error?error=OAuthCallback", expectRedirectToLogin: false, screenshotAllViewports: false },
  { name: "home", path: "/", expectRedirectToLogin: false, screenshotAllViewports: false },
  { name: "jobs", path: "/jobs", expectRedirectToLogin: false, screenshotAllViewports: false },
  { name: "onboarding-unauth", path: "/onboarding", expectRedirectToLogin: true, screenshotAllViewports: false },
  { name: "me-profile-unauth", path: "/me/profile", expectRedirectToLogin: true, screenshotAllViewports: false },
  { name: "settings-unauth", path: "/settings", expectRedirectToLogin: true, screenshotAllViewports: false },
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function exists(p) {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

async function importPlaywright() {
  const candidates = [
    "/Users/dipesh/.bun/install/cache/playwright-core@1.66.1@@@1/index.mjs",
    path.join(ROOT, "node_modules/playwright-core/index.mjs"),
    path.join(ROOT, "node_modules/playwright/index.mjs"),
  ];
  for (const p of candidates) {
    if (exists(p)) {
      return import(pathToFileURL(p).href);
    }
  }
  // Fallback to package name (works if resolvable in environment).
  return import("playwright-core");
}

function resolveChromiumExecutable() {
  const candidates = [
    "/Users/dipesh/Library/Caches/ms-playwright/chromium-1255/chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "/Users/dipesh/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "/Users/dipesh/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-x64/chrome-headless-shell",
    "/Users/dipesh/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ];
  for (const p of candidates) {
    if (exists(p)) return p;
  }
  return null;
}

function resolveAxeSource() {
  const candidates = [
    path.join(ROOT, "node_modules/axe-core/axe.min.js"),
    path.join(ROOT, "node_modules/axe-core/axe.js"),
  ];
  for (const p of candidates) {
    if (exists(p)) return fs.readFileSync(p, "utf8");
  }
  // Graceful fallback: search node_modules for axe.min.js/axe.js
  try {
    const stack = [path.join(ROOT, "node_modules")];
    while (stack.length > 0) {
      const dir = stack.pop();
      if (!dir || !exists(dir)) continue;
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) {
          // Avoid deep traversal into huge dirs.
          if (ent.name === ".bin" || ent.name === ".cache") continue;
          if (full.split(path.sep).length - ROOT.split(path.sep).length > 6) continue;
          stack.push(full);
        } else if (ent.isFile() && (ent.name === "axe.min.js" || ent.name === "axe.js") && full.includes("axe-core")) {
          return fs.readFileSync(full, "utf8");
        }
      }
    }
  } catch {
    // ignore search failures
  }
  return null;
}

function isSeriousOrCritical(violation) {
  return violation?.impact === "serious" || violation?.impact === "critical";
}

async function runAxe(page, axeSource) {
  if (!axeSource) {
    return {
      skipped: true,
      reason: "axe-core source not found in node_modules",
      violations: [],
      seriousOrCritical: [],
    };
  }
  // Inject axe only if not already present.
  const hasAxe = await page.evaluate(() => Boolean(globalThis.axe && typeof globalThis.axe.run === "function"));
  if (!hasAxe) {
    await page.addScriptTag({ content: axeSource });
  }
  const results = await page.evaluate(async () => {
    // @ts-expect-error - axe injected at runtime
    const r = await globalThis.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      resultTypes: ["violations"],
    });
    return {
      violations: (r.violations || []).map((v) => ({
        id: v.id,
        impact: v.impact || null,
        help: v.help,
        description: v.description,
        nodes: (v.nodes || []).slice(0, 5).map((n) => ({
          target: n.target,
          failureSummary: n.failureSummary || null,
        })),
      })),
    };
  });
  const seriousOrCritical = results.violations.filter(isSeriousOrCritical);
  return { skipped: false, violations: results.violations, seriousOrCritical };
}

async function collectLayoutMetrics(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const scrollWidth = Math.max(doc?.scrollWidth || 0, body?.scrollWidth || 0);
    const clientWidth = doc?.clientWidth || window.innerWidth || 0;
    const horizontalOverflow = Math.max(0, scrollWidth - clientWidth - 1);

    // Unintended text clipping: visible elements whose content overflows their box.
    // Ignore intentional truncation/line-clamp/ellipsis and media/replaced elements.
    const candidates = Array.from(
      document.querySelectorAll("p,span,a,li,h1,h2,h3,h4,h5,h6,label,button,td,th,div")
    );
    let clippedTextCount = 0;
    const clippedSamples = [];
    for (const el of candidates) {
      if (!(el instanceof HTMLElement)) continue;
      if (clippedSamples.length >= 8) break;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (["hidden", "clip"].includes(style.overflowX) || ["hidden", "clip"].includes(style.overflowY)) {
        // Skip elements that are intentionally clipped (e.g. line-clamp/ellipsis containers).
        const textOverflow = style.textOverflow || "";
        const hasLineClamp = (style.webkitLineClamp || "") !== "" && (style.webkitLineClamp || "none") !== "none";
        if (textOverflow.includes("ellipsis") || hasLineClamp) continue;
        // Also skip obvious decorative/icon containers with no meaningful text.
        const text = (el.innerText || "").trim();
        if (!text) continue;
        // Only flag if the element is a leaf-ish text node carrier with overflow.
        const overX = el.scrollWidth - el.clientWidth > 2;
        const overY = el.scrollHeight - el.clientHeight > 2;
        if ((overX || overY) && text.length > 3) {
          clippedTextCount++;
          clippedSamples.push({
            tag: el.tagName.toLowerCase(),
            text: text.slice(0, 80),
            overX,
            overY,
            className: (el.className && String(el.className).slice(0, 80)) || "",
          });
        }
      }
    }

    // Overlapping critical controls (buttons/links/inputs) - heuristic AABB intersection.
    const controls = Array.from(
      document.querySelectorAll("button, a[href], input, select, textarea, [role='button']")
    ).filter((el) => {
      if (!(el instanceof HTMLElement)) return false;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.pointerEvents === "none") return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
    });

    const rects = controls.slice(0, 120).map((el) => {
      const r = el.getBoundingClientRect();
      // Fixed overlays (mobile bottom nav, drawers) intentionally layer over scrollable page content;
      // they are cleared at the end of the document via footer padding, so exclude overlay/content pairs.
      let fixed = false;
      let cur = el;
      while (cur instanceof HTMLElement) {
        if (window.getComputedStyle(cur).position === "fixed") { fixed = true; break; }
        cur = cur.parentElement;
      }
      return {
        tag: el.tagName.toLowerCase(),
        text: (el.innerText || el.getAttribute("aria-label") || el.getAttribute("name") || "").trim().slice(0, 40),
        x: r.x, y: r.y, w: r.width, h: r.height,
        fixed,
      };
    });
    const overlaps = [];
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        if (a.fixed !== b.fixed) continue;
        const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
        const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
        const area = ix * iy;
        const minArea = Math.min(a.w * a.h, b.w * b.h);
        // Flag meaningful overlap (not just 1px touch). Ignore tiny controls.
        if (area > 6 && minArea > 0 && area / minArea > 0.2 && a.w >= 20 && a.h >= 20 && b.w >= 20 && b.h >= 20) {
          overlaps.push({ a: { tag: a.tag, text: a.text }, b: { tag: b.tag, text: b.text }, overlapRatio: +(area / minArea).toFixed(2) });
          if (overlaps.length >= 8) break;
        }
      }
      if (overlaps.length >= 8) break;
    }

    // Touch targets (>=44px) for interactive controls.
    const smallTargets = [];
    for (const el of controls) {
      const r = el.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      if ((w < 44 || h < 44) && w > 0 && h > 0) {
        // Ignore inline text links inside paragraphs (common, but note them); still report.
        smallTargets.push({
          tag: el.tagName.toLowerCase(),
          text: (el.innerText || el.getAttribute("aria-label") || "").trim().slice(0, 40),
          width: w,
          height: h,
        });
        if (smallTargets.length >= 12) break;
      }
    }

    // EN/GU rendering: check that page has visible Latin text; Gujarati presence is informational.
    const bodyText = (document.body?.innerText || "").trim();
    const hasLatin = /[A-Za-z]{2,}/.test(bodyText);
    const hasGujarati = /[\u0A80-\u0AFF]/.test(bodyText);

    // 2560px container sanity: main content should not span the full viewport width excessively.
    const main = document.querySelector("main") || document.querySelector('[role="main"]') || document.body;
    const mainRect = main instanceof HTMLElement ? main.getBoundingClientRect() : null;
    const mainWidth = mainRect ? Math.round(mainRect.width) : null;

    return {
      scrollWidth,
      clientWidth,
      horizontalOverflowPx: horizontalOverflow,
      hasHorizontalOverflow: horizontalOverflow > 1,
      clippedTextCount,
      clippedSamples,
      overlapCount: overlaps.length,
      overlaps,
      smallTargetCount: smallTargets.length,
      smallTargets,
      hasLatinText: hasLatin,
      hasGujaratiText: hasGujarati,
      mainWidth,
      viewportWidth: window.innerWidth,
    };
  });
}

async function main() {
  ensureDir(REPORT_DIR);
  ensureDir(SCREENSHOT_DIR);

  const pw = await importPlaywright();
  const chromium = pw.chromium;
  if (!chromium) throw new Error("Playwright chromium API not available");

  const executablePath = resolveChromiumExecutable();
  const axeSource = resolveAxeSource();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const report = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    executablePath: executablePath || "playwright-default",
    axeAvailable: Boolean(axeSource),
    viewports: VIEWPORTS,
    pages: PAGES.map((p) => p.path),
    results: [],
    summary: { totalChecks: 0, passed: 0, failed: 0 },
  };

  try {
    for (const width of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width, height: width < 500 ? 900 : 1000 },
        locale: "en-IN",
      });
      const page = await context.newPage();

      const consoleErrors = [];
      const pageErrors = [];
      page.on("console", (msg) => {
        if (msg.type() === "error" || msg.type() === "pageerror") {
          consoleErrors.push({ type: msg.type(), text: msg.text() });
        }
      });
      page.on("pageerror", (err) => {
        pageErrors.push(String(err?.stack || err));
      });

      for (const p of PAGES) {
        const url = `${BASE_URL}${p.path}`;
        const pageConsoleErrors = [];
        const pagePageErrors = [];
        const onConsole = (msg) => {
          if (msg.type() === "error") pageConsoleErrors.push(msg.text());
        };
        const onPageError = (err) => {
          pagePageErrors.push(String(err?.stack || err));
        };
        page.on("console", onConsole);
        page.on("pageerror", onPageError);

        let navigation = { ok: false, status: null, finalUrl: null, error: null };
        try {
          const resp = await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
          navigation = {
            ok: true,
            status: resp ? resp.status() : null,
            finalUrl: page.url(),
          };
        } catch (e) {
          navigation = { ok: false, status: null, finalUrl: page.url(), error: String(e) };
        }

        // Give client components a moment to settle.
        await page.waitForTimeout(300);

        const metrics = navigation.ok ? await collectLayoutMetrics(page) : null;
        const axe = navigation.ok ? await runAxe(page, axeSource) : { skipped: true, reason: "navigation failed", violations: [], seriousOrCritical: [] };

        const finalPath = navigation.finalUrl ? new URL(navigation.finalUrl).pathname : null;
        const redirectedToLogin = Boolean(finalPath && finalPath.startsWith("/login"));
        // For unauth pages, we only require they end up on /login (not a crash/loop).
        const authRedirectOk = p.expectRedirectToLogin ? redirectedToLogin : true;

        const checks = {
          navigationOk: navigation.ok,
          noConsoleErrors: pageConsoleErrors.length === 0,
          noPageErrors: pagePageErrors.length === 0,
          noHorizontalOverflow: metrics ? !metrics.hasHorizontalOverflow : false,
          noClippedText: metrics ? metrics.clippedTextCount === 0 : false,
          noOverlappingControls: metrics ? metrics.overlapCount === 0 : false,
          touchTargetsOk: metrics ? metrics.smallTargetCount === 0 : false,
          axeSeriousCriticalZero: axe.seriousOrCritical.length === 0,
          hasLatinText: metrics ? metrics.hasLatinText : false,
          authRedirectOk,
          maxWidthContainerAt2560: width !== 2560 || !metrics
            ? true
            : (metrics.mainWidth !== null ? metrics.mainWidth <= 1800 : true),
        };

        const failedChecks = Object.entries(checks).filter(([, v]) => v !== true).map(([k]) => k);
        report.summary.totalChecks += Object.keys(checks).length;
        report.summary.passed += Object.values(checks).filter(Boolean).length;
        report.summary.failed += failedChecks.length;

        // Screenshot policy: login for all viewports; others for representative viewports.
        const representative = new Set([320, 768, 1440, 2560]);
        const shouldScreenshot = p.screenshotAllViewports || representative.has(width);
        let screenshotPath = null;
        if (shouldScreenshot && navigation.ok) {
          const fileName = `${p.name}-${width}.png`;
          screenshotPath = path.join(SCREENSHOT_DIR, fileName);
          await page.screenshot({ path: screenshotPath, fullPage: true });
        }

        report.results.push({
          viewport: { width, height: width < 500 ? 900 : 1000 },
          page: p.name,
          path: p.path,
          url,
          navigation,
          checks,
          failedChecks,
          metrics,
          axe: {
            skipped: axe.skipped || false,
            reason: axe.reason || null,
            seriousOrCriticalCount: axe.seriousOrCritical.length,
            seriousOrCritical: axe.seriousOrCritical,
            violationCount: axe.violations.length,
          },
          consoleErrors: pageConsoleErrors.slice(0, 20),
          pageErrors: pagePageErrors.slice(0, 10),
          screenshot: screenshotPath ? path.relative(ROOT, screenshotPath) : null,
        });

        page.off("console", onConsole);
        page.off("pageerror", onPageError);
      }

      // Keep aggregated noise from page-level listeners from growing unbounded.
      void consoleErrors;
      void pageErrors;
      await context.close();
    }
  } finally {
    await browser.close();
  }

  const reportPath = path.join(REPORT_DIR, "verification-playwright.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`Wrote report: ${path.relative(ROOT, reportPath)}`);
  console.log(`Screenshots: ${path.relative(ROOT, SCREENSHOT_DIR)}`);
  console.log(`Summary: ${report.summary.passed}/${report.summary.totalChecks} checks passed, ${report.summary.failed} failed`);

  // Exit non-zero when there are failures (useful for CI/manual gate).
  if (report.summary.failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
