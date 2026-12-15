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
const PORT = 3120;
const BASE_URL = `http://localhost:${PORT}`;
const OUT_DIR = path.join(process.cwd(), "docs/redesign/screenshots/phase-11.10");
const MATRIX_PATH = path.join(process.cwd(), "docs/redesign/phase-11.10-matrix.json");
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

async function measureRoute(page, routeUrl, opts = {}) {
  await page.goto(routeUrl, { waitUntil: "networkidle" });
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
  await page.waitForTimeout(200);

  const metrics = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth > window.innerWidth;
    const h1Count = document.querySelectorAll("h1").length;
    const hasMain = Boolean(document.querySelector("main"));
    const lcpEntries = performance.getEntriesByType("largest-contentful-paint");
    const lcpMs = lcpEntries.length
      ? Math.round(lcpEntries[lcpEntries.length - 1].startTime)
      : null;
    const clsEntries = performance.getEntriesByType("layout-shift");
    const cls = Number(
      clsEntries
        .filter((e) => !e.hadRecentInput)
        .reduce((sum, e) => sum + (e.value || 0), 0)
        .toFixed(4)
    );
    return { overflow, h1Count, hasMain, lcpMs, cls, finalUrl: window.location.pathname };
  });

  await page.evaluate(axeSource);
  const axeResult = await page.evaluate(async () => {
    const res = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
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
    await page.screenshot({ path: path.join(OUT_DIR, opts.screenshot), fullPage: false });
  }

  return { ...metrics, axeViolations: axeResult.violations };
}

async function run() {
  const server = spawn("bun", ["run", "start", "--", "-p", String(PORT)], {
    cwd: process.cwd(),
    stdio: "ignore",
    env: { ...process.env, AUTH_URL: BASE_URL },
  });

  const tokenEmpty = `pw-empty-${crypto.randomBytes(16).toString("hex")}`;
  const tokenPopulated = `pw-pop-${crypto.randomBytes(16).toString("hex")}`;
  const tokenOnboarding = `pw-ob-${crypto.randomBytes(16).toString("hex")}`;
  const tokenAdmin = `pw-adm-${crypto.randomBytes(16).toString("hex")}`;
  const createdUserIds = [];
  const matrix = [];

  try {
    await waitForServer(`${BASE_URL}/login`);

    const sampleRec = await prisma.recruitment.findFirst({
      select: { id: true, slug: true },
    });

    const userEmpty = await prisma.user.create({
      data: {
        email: `pw-empty-${Date.now()}@example.invalid`,
        name: "Empty Aspirant",
        onboardingCompleted: true,
        candidateProfile: {
          create: {
            fullName: "Empty Aspirant",
            reservationCategory: "General",
            gujaratDomicile: true,
          },
        },
        sessions: {
          create: {
            sessionToken: tokenEmpty,
            expires: new Date(Date.now() + 60 * 60 * 1000),
          },
        },
      },
    });
    createdUserIds.push(userEmpty.id);

    const userPop = await prisma.user.create({
      data: {
        email: `pw-pop-${Date.now()}@example.invalid`,
        name: "Populated Aspirant",
        onboardingCompleted: true,
        candidateProfile: {
          create: {
            fullName: "Populated Aspirant",
            dateOfBirth: "1999-05-14",
            gender: "male",
            reservationCategory: "SEBC",
            gujaratDomicile: true,
            computerQualification: "CCC+",
            languages: "Gujarati, English",
          },
        },
        sessions: {
          create: {
            sessionToken: tokenPopulated,
            expires: new Date(Date.now() + 60 * 60 * 1000),
          },
        },
        notifications: {
          create: {
            category: "app_deadline",
            title: "Application deadline approaching for tracked recruitment",
            titleGu: "ટ્રેક કરેલ ભરતીની અરજી અંતિમ તારીખ નજીક છે",
            unread: true,
          },
        },
        documentChecklists: {
          create: {
            category: "Category",
            title: "Non-Creamy Layer Certificate",
            status: "ready",
            note: "Valid for current financial year",
          },
        },
        ...(sampleRec
          ? {
              applications: {
                create: {
                  recruitmentId: sampleRec.id,
                  stage: "applied",
                  appliedDateIso: "2026-12-10",
                  notes: "Submitted online application",
                },
              },
              savedResources: {
                create: {
                  resourceType: "job",
                  resourceId: sampleRec.id,
                },
              },
              trackedExams: {
                create: {
                  recruitmentId: sampleRec.id,
                },
              },
            }
          : {}),
      },
    });
    createdUserIds.push(userPop.id);

    const userOb = await prisma.user.create({
      data: {
        email: `pw-ob-${Date.now()}@example.invalid`,
        name: "Onboarding Aspirant",
        onboardingCompleted: false,
        sessions: {
          create: {
            sessionToken: tokenOnboarding,
            expires: new Date(Date.now() + 60 * 60 * 1000),
          },
        },
      },
    });
    createdUserIds.push(userOb.id);

    const userAdmin = await prisma.user.create({
      data: {
        email: `pw-adm-${Date.now()}@example.invalid`,
        name: "Audit Admin",
        role: "admin",
        onboardingCompleted: true,
        candidateProfile: {
          create: {
            fullName: "Audit Admin",
            reservationCategory: "General",
            gujaratDomicile: true,
          },
        },
        sessions: {
          create: {
            sessionToken: tokenAdmin,
            expires: new Date(Date.now() + 60 * 60 * 1000),
          },
        },
      },
    });
    createdUserIds.push(userAdmin.id);

    const browser = await chromium.launch({
      executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      headless: true,
    });

    const consoleErrors = [];
    try {
      // 1. Public & Guest Sweep across key viewports
      const guestViewports = [
        { width: 320, height: 844, label: "320" },
        { width: 390, height: 844, label: "390" },
        { width: 640, height: 360, label: "640x360-landscape" },
        { width: 768, height: 1024, label: "768" },
        { width: 1024, height: 768, label: "1024" },
        { width: 1440, height: 900, label: "1440" },
        { width: 1920, height: 1080, label: "1920" },
      ];
      const publicRoutes = [
        "/jobs",
        "/updates",
        "/updates/admit-cards",
        "/exams",
        "/exams/calendar",
        "/preparation",
        "/preparation/syllabus",
        "/preparation/papers",
        "/login",
        "/auth/error?error=AccessDenied",
      ];

      for (const vp of guestViewports) {
        const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        const page = await ctx.newPage();
        page.on("pageerror", (e) => consoleErrors.push(e.message));
        for (const r of publicRoutes) {
          const shot =
            vp.label === "390" && r === "/exams/calendar"
              ? "calendar-390-mobile.png"
              : vp.label === "320" && r === "/jobs"
                ? "jobs-320-mobile.png"
                : null;
          const res = await measureRoute(page, `${BASE_URL}${r}`, { screenshot: shot });
          matrix.push({
            route: r,
            viewport: vp.label,
            session: "guest",
            locale: "en",
            theme: "light",
            ...res,
          });
        }
        await ctx.close();
      }

      // 2. Populated Workspace User (Desktop 1440 light/dark/GU + Mobile 390)
      const popCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await popCtx.addCookies([
        { name: "authjs.session-token", value: tokenPopulated, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
      ]);
      const popPage = await popCtx.newPage();
      popPage.on("pageerror", (e) => consoleErrors.push(e.message));

      const workspaceRoutes = [
        "/dashboard",
        "/me/applications",
        "/me/saved",
        "/me/notifications",
        "/me/documents",
        "/me/profile",
        "/settings",
      ];

      for (const r of workspaceRoutes) {
        const shot = r === "/dashboard" ? "dashboard-populated-1440-light.png" : null;
        const res = await measureRoute(popPage, `${BASE_URL}${r}`, { screenshot: shot });
        matrix.push({ route: r, viewport: "1440", session: "populated", locale: "en", theme: "light", ...res });
      }

      // Dark + GU on populated dashboard
      matrix.push({
        route: "/dashboard",
        viewport: "1440",
        session: "populated",
        locale: "en",
        theme: "dark",
        ...(await measureRoute(popPage, `${BASE_URL}/dashboard`, { dark: true, screenshot: "dashboard-populated-1440-dark.png" })),
      });
      matrix.push({
        route: "/dashboard",
        viewport: "1440",
        session: "populated",
        locale: "gu",
        theme: "light",
        ...(await measureRoute(popPage, `${BASE_URL}/dashboard`, { locale: "gu", screenshot: "dashboard-populated-1440-gu.png" })),
      });

      // Reset to EN light, check mobile 390 populated
      await popPage.setViewportSize({ width: 390, height: 844 });
      for (const r of ["/dashboard", "/me/applications", "/me/profile"]) {
        const shot =
          r === "/dashboard"
            ? "dashboard-populated-390-mobile.png"
            : r === "/me/applications"
              ? "applications-populated-390-mobile.png"
              : null;
        const res = await measureRoute(popPage, `${BASE_URL}${r}`, { locale: "en", screenshot: shot });
        matrix.push({ route: r, viewport: "390", session: "populated", locale: "en", theme: "light", ...res });
      }
      await popCtx.close();

      // 3. Empty Workspace User + Cross-Account Isolation Check
      const emptyCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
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
        ...(await measureRoute(emptyPage, `${BASE_URL}/me/applications`, { screenshot: "applications-empty-390-mobile.png" })),
      });

      // Verify empty user cannot delete populated user's application
      const popApp = await prisma.userApplication.findFirst({ where: { userId: userPop.id } });
      const crossDeleteStatus = popApp
        ? await emptyPage.evaluate(async (id) => {
            const r = await fetch(`/api/workspace/applications?id=${encodeURIComponent(id)}`, { method: "DELETE" });
            return r.status;
          }, popApp.id)
        : null;
      console.log("CROSS_ACCOUNT_DELETE_STATUS:", crossDeleteStatus);
      await emptyCtx.close();

      // 4. Onboarding + Admin checks
      const obCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await obCtx.addCookies([
        { name: "authjs.session-token", value: tokenOnboarding, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
      ]);
      const obPage = await obCtx.newPage();
      matrix.push({
        route: "/onboarding",
        viewport: "1440",
        session: "onboarding",
        locale: "en",
        theme: "light",
        ...(await measureRoute(obPage, `${BASE_URL}/onboarding`)),
      });
      await obCtx.close();

      const admCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await admCtx.addCookies([
        { name: "authjs.session-token", value: tokenAdmin, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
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

      fs.writeFileSync(MATRIX_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), consoleErrors, results: matrix }, null, 2));
      const overflowCount = matrix.filter((m) => m.overflow).length;
      const axeFailCount = matrix.filter((m) => m.axeViolations.some((v) => v.impact === "critical" || v.impact === "serious")).length;
      console.log(`AUDIT_SUMMARY: total=${matrix.length} overflow=${overflowCount} axeCriticalSerious=${axeFailCount} consoleErrors=${consoleErrors.length}`);
      if (axeFailCount > 0) {
        console.log("AXE_ISSUES:", JSON.stringify(matrix.filter((m) => m.axeViolations.length > 0).slice(0, 10), null, 2));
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
