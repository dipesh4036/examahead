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
const PORT = 3123;
const BASE_URL = `http://localhost:${PORT}`;
const OUT_DIR = path.join(process.cwd(), "docs/redesign/screenshots/phase-11.11");
const MATRIX_PATH = path.join(process.cwd(), "docs/redesign/phase-11.11-matrix.json");
fs.mkdirSync(OUT_DIR, { recursive: true });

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

const OBSERVER_INIT_SCRIPT = () => {
  window.__pwMetrics = { lcpMs: null, cls: 0, maxEventMs: null };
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
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const d = Math.round(entry.duration);
        if (window.__pwMetrics.maxEventMs === null || d > window.__pwMetrics.maxEventMs) {
          window.__pwMetrics.maxEventMs = d;
        }
      }
    }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  } catch {}
};

async function measureRoute(page, routeUrl, opts = {}) {
  const resp = await page.goto(routeUrl, { waitUntil: "networkidle" });
  const httpStatus = resp ? resp.status() : null;

  if (opts.dark) {
    await page.evaluate(() => document.documentElement.classList.add("dark"));
  } else {
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
  }

  if (opts.locale) {
    await page.evaluate((loc) => {
      window.localStorage.setItem("examahead:locale", loc);
      window.dispatchEvent(new Event("examahead:prefs-change"));
    }, opts.locale);
  }

  if (opts.waitForText) {
    try {
      await page.waitForFunction(
        (txt) => document.body.innerText.includes(txt),
        opts.waitForText,
        { timeout: 10000 }
      );
    } catch (err) {
      const bodyPreview = await page.evaluate(async () => {
        const mainTxt = (document.querySelector("main")?.innerText || "").slice(0, 300);
        return `MAIN=${mainTxt}`;
      });
      console.error("WAIT_FOR_TEXT_FAILED:", opts.waitForText, "BODY:", bodyPreview);
      throw err;
    }
  }

  await page.waitForTimeout(250);

  if (opts.clickSelector) {
    await page.click(opts.clickSelector).catch(() => {});
    await page.waitForTimeout(100);
  }

  const metrics = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth > window.innerWidth;
    const h1Count = document.querySelectorAll("h1").length;
    const hasMain = Boolean(document.querySelector("main"));
    const m = window.__pwMetrics || { lcpMs: null, cls: 0, maxEventMs: null };
    return {
      overflow,
      h1Count,
      hasMain,
      lcpMs: m.lcpMs,
      cls: m.cls,
      interactionMs: m.maxEventMs,
      finalPath: window.location.pathname,
    };
  });

  await page.evaluate(axeSource);
  const axeResult = await page.evaluate(async () => {
    const res = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return {
      violations: res.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
        help: v.help,
      })),
    };
  });

  if (opts.screenshot) {
    await page.screenshot({
      path: path.join(OUT_DIR, opts.screenshot),
      fullPage: Boolean(opts.fullPage),
    });
  }

  return {
    httpStatus,
    ...metrics,
    axeViolations: axeResult.violations,
    passed: !metrics.overflow && axeResult.violations.length === 0,
  };
}

async function run() {
  const server = spawn("bun", ["run", "start", "--", "-p", String(PORT)], {
    cwd: process.cwd(),
    stdio: "ignore",
    env: { ...process.env, AUTH_URL: BASE_URL },
  });

  const tokenEmpty = `pw-empty-${crypto.randomBytes(16).toString("hex")}`;
  const tokenPopA = `pw-popa-${crypto.randomBytes(16).toString("hex")}`;
  const tokenPopB = `pw-popb-${crypto.randomBytes(16).toString("hex")}`;
  const tokenOb = `pw-ob-${crypto.randomBytes(16).toString("hex")}`;
  const tokenAdm = `pw-adm-${crypto.randomBytes(16).toString("hex")}`;
  const createdUserIds = [];
  const matrix = [];

  try {
    await waitForServer(`${BASE_URL}/login`);

    const [sampleRec, sampleUpd, sampleExam, sampleSyl] = await Promise.all([
      prisma.recruitment.findFirst({ select: { id: true, slug: true, title: true } }),
      prisma.recruitmentUpdate.findFirst({ select: { slug: true } }),
      prisma.exam.findFirst({ select: { slug: true } }),
      prisma.syllabus.findFirst({ select: { slug: true } }),
    ]);

    const userEmpty = await prisma.user.create({
      data: {
        email: `pw-empty-${Date.now()}@example.invalid`,
        name: "Empty Aspirant",
        onboardingCompleted: true,
        candidateProfile: {
          create: { fullName: "Empty Aspirant", reservationCategory: "General", gujaratDomicile: true },
        },
        sessions: { create: { sessionToken: tokenEmpty, expires: new Date(Date.now() + 3600000) } },
      },
    });
    createdUserIds.push(userEmpty.id);

    const userPopA = await prisma.user.create({
      data: {
        email: `pw-popa-${Date.now()}@example.invalid`,
        name: "Populated Aspirant A",
        onboardingCompleted: true,
        candidateProfile: {
          create: {
            fullName: "Populated Aspirant A",
            dateOfBirth: "1999-05-14",
            gender: "male",
            reservationCategory: "SEBC",
            gujaratDomicile: true,
            computerQualification: "CCC+",
            languages: "Gujarati, English",
          },
        },
        sessions: { create: { sessionToken: tokenPopA, expires: new Date(Date.now() + 3600000) } },
        notifications: {
          create: {
            category: "app_deadline",
            title: "Seeded Deadline Alert",
            titleGu: "સીડેડ અંતિમ તારીખ ચેતવણી",
            unread: true,
          },
        },
        documentChecklists: {
          create: {
            category: "Category",
            title: "Non-Creamy Layer Certificate",
            status: "ready",
            note: "Fixture note",
          },
        },
        ...(sampleRec
          ? {
              applications: {
                create: {
                  recruitmentId: sampleRec.id,
                  stage: "applied",
                  appliedDateIso: "2026-12-10",
                  notes: "Seeded application note",
                },
              },
              savedResources: { create: { resourceType: "job", resourceId: sampleRec.id } },
              trackedExams: { create: { recruitmentId: sampleRec.id } },
            }
          : {}),
      },
    });
    createdUserIds.push(userPopA.id);

    const userPopB = await prisma.user.create({
      data: {
        email: `pw-popb-${Date.now()}@example.invalid`,
        name: "Populated Aspirant B",
        onboardingCompleted: true,
        candidateProfile: {
          create: { fullName: "Populated Aspirant B", reservationCategory: "General", gujaratDomicile: true },
        },
        sessions: { create: { sessionToken: tokenPopB, expires: new Date(Date.now() + 3600000) } },
      },
    });
    createdUserIds.push(userPopB.id);

    const userOb = await prisma.user.create({
      data: {
        email: `pw-ob-${Date.now()}@example.invalid`,
        name: "Onboarding Aspirant",
        onboardingCompleted: false,
        sessions: { create: { sessionToken: tokenOb, expires: new Date(Date.now() + 3600000) } },
      },
    });
    createdUserIds.push(userOb.id);

    const userAdm = await prisma.user.create({
      data: {
        email: `pw-adm-${Date.now()}@example.invalid`,
        name: "Audit Admin",
        role: "admin",
        onboardingCompleted: true,
        candidateProfile: {
          create: { fullName: "Audit Admin", reservationCategory: "General", gujaratDomicile: true },
        },
        sessions: { create: { sessionToken: tokenAdm, expires: new Date(Date.now() + 3600000) } },
      },
    });
    createdUserIds.push(userAdm.id);

    const browser = await chromium.launch({
      executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      headless: true,
    });

    const consoleErrors = [];
    try {
      // 1. Populated User A (1440 light/dark/GU + 390 mobile with explicit fixture assertion)
      const popCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await popCtx.addInitScript(OBSERVER_INIT_SCRIPT);
      await popCtx.addCookies([
        { name: "authjs.session-token", value: tokenPopA, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
      ]);
      const popPage = await popCtx.newPage();
      popPage.on("pageerror", (e) => consoleErrors.push(e.message));

      for (const r of [
        "/dashboard",
        "/me/applications",
        "/me/saved",
        "/me/notifications",
        "/me/documents",
        "/me/profile",
        "/settings",
      ]) {
        const waitForText =
          r === "/me/applications" && sampleRec
            ? sampleRec.title.slice(0, 20)
            : r === "/me/notifications"
              ? "Seeded Deadline Alert"
              : r === "/me/profile"
                ? "Populated Aspirant A"
                : undefined;
        const shot = r === "/dashboard" ? "dashboard-populated-1440-light.png" : null;
        const res = await measureRoute(popPage, `${BASE_URL}${r}`, {
          waitForText,
          screenshot: shot,
          fullPage: r === "/dashboard",
        });
        matrix.push({ route: r, viewport: "1440", session: "populated-A", locale: "en", theme: "light", ...res });
      }

      matrix.push({
        route: "/dashboard",
        viewport: "1440",
        session: "populated-A",
        locale: "en",
        theme: "dark",
        ...(await measureRoute(popPage, `${BASE_URL}/dashboard`, { dark: true, screenshot: "dashboard-populated-1440-dark.png" })),
      });
      matrix.push({
        route: "/dashboard",
        viewport: "1440",
        session: "populated-A",
        locale: "gu",
        theme: "light",
        ...(await measureRoute(popPage, `${BASE_URL}/dashboard`, { locale: "gu", screenshot: "dashboard-populated-1440-gu.png" })),
      });

      await popCtx.close();

      const popMobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await popMobileCtx.addInitScript(OBSERVER_INIT_SCRIPT);
      await popMobileCtx.addCookies([
        { name: "authjs.session-token", value: tokenPopA, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
      ]);
      const popMobilePage = await popMobileCtx.newPage();
      popMobilePage.on("pageerror", (e) => consoleErrors.push(e.message));
      matrix.push({
        route: "/dashboard",
        viewport: "390",
        session: "populated-A",
        locale: "en",
        theme: "light",
        ...(await measureRoute(popMobilePage, `${BASE_URL}/dashboard`, { locale: "en", screenshot: "dashboard-populated-390-mobile.png" })),
      });
      matrix.push({
        route: "/me/applications",
        viewport: "390",
        session: "populated-A",
        locale: "en",
        theme: "light",
        ...(await measureRoute(popMobilePage, `${BASE_URL}/me/applications`, {
          locale: "en",
          waitForText: sampleRec ? sampleRec.title.slice(0, 15) : undefined,
          screenshot: "applications-populated-390-mobile.png",
        })),
      });
      await popMobileCtx.close();

      // 3. Empty User + User B Cross-Account Isolation
      const emptyCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await emptyCtx.addInitScript(OBSERVER_INIT_SCRIPT);
      await emptyCtx.addCookies([
        { name: "authjs.session-token", value: tokenEmpty, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
      ]);
      const emptyPage = await emptyCtx.newPage();
      matrix.push({
        route: "/me/applications",
        viewport: "390",
        session: "empty",
        locale: "en",
        theme: "light",
        ...(await measureRoute(emptyPage, `${BASE_URL}/me/applications`, {
          waitForText: "No applications tracked yet",
          screenshot: "applications-empty-390-mobile.png",
        })),
      });
      await emptyCtx.close();

      const popBCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await popBCtx.addCookies([
        { name: "authjs.session-token", value: tokenPopB, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
      ]);
      const popBPage = await popBCtx.newPage();
      await popBPage.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
      const appA = await prisma.userApplication.findFirst({ where: { userId: userPopA.id } });
      const crossDel = appA
        ? await popBPage.evaluate(async (id) => {
            const r = await fetch(`/api/workspace/applications?id=${encodeURIComponent(id)}`, { method: "DELETE" });
            return r.status;
          }, appA.id)
        : null;
      await popBCtx.close();

      // 4. Onboarding + Admin + Production Guards
      const obCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await obCtx.addInitScript(OBSERVER_INIT_SCRIPT);
      await obCtx.addCookies([
        { name: "authjs.session-token", value: tokenOb, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
      ]);
      const obPage = await obCtx.newPage();
      matrix.push({
        route: "/onboarding",
        viewport: "1440",
        session: "onboarding",
        locale: "en",
        theme: "light",
        ...(await measureRoute(obPage, `${BASE_URL}/onboarding`, { screenshot: "onboarding-1440-light.png" })),
      });
      await obCtx.close();

      const admCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await admCtx.addInitScript(OBSERVER_INIT_SCRIPT);
      await admCtx.addCookies([
        { name: "authjs.session-token", value: tokenAdm, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
      ]);
      const admPage = await admCtx.newPage();
      matrix.push({
        route: "/admin/data-health",
        viewport: "1440",
        session: "admin",
        locale: "en",
        theme: "light",
        ...(await measureRoute(admPage, `${BASE_URL}/admin/data-health`, { screenshot: "admin-1440-light.png" })),
      });
      await admCtx.close();

      const designGuardRes = await fetch(`${BASE_URL}/design-system`, { redirect: "manual" });
      const notFoundRes = await fetch(`${BASE_URL}/non-existent-route-404`);

      // Public & Detail Routes (1440 & 390 + boundary widths)
      const publicRoutes = [
        "/jobs",
        ...(sampleRec ? [`/jobs/${sampleRec.slug}`] : []),
        "/updates",
        "/updates/new-recruitment",
        "/updates/admit-cards",
        "/updates/results",
        "/updates/answer-keys",
        "/updates/corrigendum",
        "/updates/exam-schedule",
        "/updates/document-verification",
        ...(sampleUpd ? [`/updates/${sampleUpd.slug}`] : []),
        "/exams",
        ...(sampleExam ? [`/exams/${sampleExam.slug}`] : []),
        "/exams/calendar",
        "/preparation",
        "/preparation/syllabus",
        ...(sampleSyl ? [`/preparation/syllabus/${sampleSyl.slug}`] : []),
        "/preparation/papers",
        "/login",
        "/auth/error?error=AccessDenied",
      ];

      const publicResults = await Promise.all(
        [
          { width: 1440, height: 900, label: "1440" },
          { width: 390, height: 844, label: "390" },
        ].map(async (vp) => {
          const rows = [];
          const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
          await ctx.addInitScript(OBSERVER_INIT_SCRIPT);
          const page = await ctx.newPage();
          page.on("pageerror", (e) => consoleErrors.push(e.message));
          for (const r of publicRoutes) {
            const shot =
              vp.label === "1440" && r === "/jobs"
                ? "jobs-1440-light.png"
                : vp.label === "390" && r === "/exams/calendar"
                  ? "calendar-390-mobile.png"
                  : null;
            const res = await measureRoute(page, `${BASE_URL}${r}`, { screenshot: shot });
            rows.push({ route: r, viewport: vp.label, session: "guest", locale: "en", theme: "light", ...res });
          }
          await ctx.close();
          return rows;
        })
      );
      for (const rows of publicResults) matrix.push(...rows);

      const boundaryResults = await Promise.all(
        [
          { width: 320, height: 844, label: "320" },
          { width: 360, height: 844, label: "360" },
          { width: 430, height: 932, label: "430" },
          { width: 640, height: 360, label: "640x360" },
          { width: 768, height: 1024, label: "768" },
          { width: 1024, height: 768, label: "1024" },
          { width: 1280, height: 800, label: "1280" },
          { width: 1920, height: 1080, label: "1920" },
        ].map(async (vp) => {
          const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
          await ctx.addInitScript(OBSERVER_INIT_SCRIPT);
          const page = await ctx.newPage();
          page.on("pageerror", (e) => consoleErrors.push(e.message));
          const res = await measureRoute(page, `${BASE_URL}/jobs`, {
            clickSelector: 'button[type="button"]',
          });
          await ctx.close();
          return { route: "/jobs", viewport: vp.label, session: "guest", locale: "en", theme: "light", ...res };
        })
      );
      matrix.push(...boundaryResults);

      const summary = {
        totalChecks: matrix.length,
        overflowCount: matrix.filter((m) => m.overflow).length,
        axeViolationsTotal: matrix.reduce((s, m) => s + m.axeViolations.length, 0),
        consoleErrorsCount: consoleErrors.length,
        crossAccountDeleteStatus: crossDel,
        designSystemProdStatus: designGuardRes.status,
        notFoundStatus: notFoundRes.status,
      };

      fs.writeFileSync(
        MATRIX_PATH,
        JSON.stringify({ generatedAt: new Date().toISOString(), summary, consoleErrors, results: matrix }, null, 2)
      );
      console.log("AUDIT_SUMMARY:", JSON.stringify(summary));
      if (summary.axeViolationsTotal > 0 || summary.overflowCount > 0 || summary.consoleErrorsCount > 0) {
        console.log("FAILING_ROWS:", JSON.stringify(matrix.filter((m) => !m.passed), null, 2));
        process.exitCode = 1;
      }
    } finally {
      await browser.close();
    }
  } finally {
    for (const id of createdUserIds) {
      await prisma.user.delete({ where: { id } }).catch(() => {});
    }
    await prisma.$disconnect();
    server.kill("SIGTERM");
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
