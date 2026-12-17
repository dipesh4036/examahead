import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const require = createRequire("/tmp/pw/package.json");
const { chromium } = require("playwright-core");
const axeSource = fs.readFileSync(require.resolve("axe-core"), "utf8");
const { PrismaClient } = require(
  path.join(process.cwd(), "node_modules/@prisma/client")
);

const prisma = new PrismaClient();
const PORT = 3125;
const BASE_URL = `http://localhost:${PORT}`;
const OUT_DIR = path.join(process.cwd(), "docs/redesign/screenshots/phase-12.2.5");
const MATRIX_PATH = path.join(process.cwd(), "docs/redesign/12.2.5/browser-matrix.json");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(MATRIX_PATH), { recursive: true });

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Server did not respond on ${url}`);
}

const server = spawn("bun", ["run", "start", "--", "-p", String(PORT)], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    AUTH_URL: BASE_URL,
  },
  stdio: "ignore",
});

const prefix = `p1225-ui-${Date.now()}`;
const sessionToken = crypto.randomBytes(24).toString("hex");
let userId = "";

try {
  await waitForServer(`${BASE_URL}/jobs`);

  const auth = await prisma.recruitingAuthority.upsert({
    where: { code: "GPSC" },
    update: {},
    create: {
      code: "GPSC",
      name: "Gujarat Public Service Commission",
      portalUrl: "https://gpsc.gujarat.gov.in",
    },
  });

  await prisma.recruitment.create({
    data: {
      slug: `${prefix}-new-16`,
      authorityId: auth.id,
      adNumber: `${prefix}-16`,
      title: "GPSC Assistant Engineer Class-2 (Civil)",
      titleGu: "GPSC મદદનીશ ઇજનેર વર્ગ-૨ (સિવિલ)",
      department: "Narmada Water Resources",
      status: "open",
      publishedAtIso: "2026-12-16",
      verificationState: "NEEDS_REVIEW",
      sourceUrl: "https://gpsc.gujarat.gov.in/advt",
      importantDates: {
        create: {
          kind: "application_close",
          dateIso: "2026-12-30",
          dateLabel: "30 Dec 2026",
          certainty: "confirmed",
        },
      },
    },
  });

  await prisma.recruitmentUpdate.create({
    data: {
      slug: `${prefix}-upd`,
      authorityId: auth.id,
      category: "admit-cards",
      title: "Call Letter Released for Preliminary Exam",
      titleGu: "પ્રિલિમિનરી પરીક્ષાના કોલ લેટર જાહેર",
      shortDescription: "Download call letter from OJAS portal",
      officialPdfUrl: "https://gpsc.gujarat.gov.in/call-letter.pdf",
      sourceUrl: "https://gpsc.gujarat.gov.in/updates",
    },
  });

  await prisma.calendarEvent.create({
    data: {
      title: "GPSC Prelims Exam 2026",
      titleGu: "GPSC પ્રિલિમ્સ પરીક્ષા ૨૦૨૬",
      dateIso: "2026-12-28",
      eventType: "exam",
      status: "confirmed",
      officialUrl: "https://gpsc.gujarat.gov.in/calendar",
    },
  });

  const user = await prisma.user.create({
    data: {
      name: "Test Aspirant",
      email: `${prefix}@example.test`,
      role: "user",
      onboardingCompleted: true,
      sessions: {
        create: {
          sessionToken,
          expires: new Date(Date.now() + 3600_000),
        },
      },
    },
  });
  userId = user.id;

  const browser = await chromium.launch({
    headless: true,
    executablePath:
      "/Users/dipesh/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell",
  });
  const results = [];

  const cases = [
    { name: "dashboard-1440-light", path: "/dashboard", w: 1440, h: 900, theme: "light", auth: true },
    { name: "dashboard-390-mobile", path: "/dashboard", w: 390, h: 844, theme: "light", auth: true },
    { name: "dashboard-1440-dark", path: "/dashboard", w: 1440, h: 900, theme: "dark", auth: true },
    { name: "jobs-1440-light", path: "/jobs", w: 1440, h: 900, theme: "light", auth: false },
    { name: "jobs-390-mobile", path: "/jobs", w: 390, h: 844, theme: "light", auth: false },
    { name: "updates-1440-light", path: "/updates", w: 1440, h: 900, theme: "light", auth: false },
    { name: "calendar-390-agenda", path: "/exams/calendar", w: 390, h: 844, theme: "light", auth: false },
    { name: "calendar-1440-month", path: "/exams/calendar?view=month", w: 1440, h: 900, theme: "light", auth: false },
  ];

  for (const c of cases) {
    const context = await browser.newContext({
      viewport: { width: c.w, height: c.h },
    });
    if (c.auth) {
      await context.addCookies([
        {
          name: "authjs.session-token",
          value: sessionToken,
          domain: "localhost",
          path: "/",
          httpOnly: true,
        },
      ]);
    }
    const page = await context.newPage();
    await page.addInitScript((theme) => {
      window.localStorage.setItem("theme", theme);
      window.__pwMetrics = { lcpMs: null, cls: 0 };
      try {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          if (entries.length > 0) {
            window.__pwMetrics.lcpMs = Math.round(entries[entries.length - 1].startTime);
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
      } catch {}
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) {
              window.__pwMetrics.cls = Number((window.__pwMetrics.cls + entry.value).toFixed(4));
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
      } catch {}
    }, c.theme);

    const consoleErrors = [];
    page.on("pageerror", (e) => consoleErrors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto(`${BASE_URL}${c.path}`, { waitUntil: "networkidle" });
    await page.addScriptTag({ content: axeSource });
    const audit = await page.evaluate(async () => {
      const overflow =
        document.documentElement.scrollWidth > window.innerWidth;
      const axe = await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
      });
      const serious = axe.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical"
      );
      return {
        url: window.location.pathname,
        overflow,
        lcpMs: window.__pwMetrics?.lcpMs ?? null,
        cls: window.__pwMetrics?.cls ?? 0,
        seriousViolations: serious.map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length })),
      };
    });

    await page.screenshot({
      path: path.join(OUT_DIR, `${c.name}.png`),
      fullPage: false,
    });
    results.push({ ...c, ...audit, consoleErrors });
    await context.close();
  }

  await browser.close();
  fs.writeFileSync(MATRIX_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));
  console.log(JSON.stringify(results, null, 2));
} finally {
  server.kill("SIGTERM");
  await prisma.recruitment.deleteMany({ where: { adNumber: { startsWith: prefix } } });
  await prisma.recruitmentUpdate.deleteMany({ where: { slug: { startsWith: prefix } } });
  await prisma.calendarEvent.deleteMany({ where: { title: "GPSC Prelims Exam 2026" } });
  if (userId) await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
}
