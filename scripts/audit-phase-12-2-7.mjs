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
const PORT = 3127;
const BASE_URL = `http://localhost:${PORT}`;
const OUT_DIR = path.join(
  process.cwd(),
  "docs/redesign/screenshots/phase-12.2.7"
);
const MATRIX_PATH = path.join(
  process.cwd(),
  "docs/redesign/12.2.7/browser-matrix.json"
);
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
    MATERIALS_ENABLED: "true",
    MATERIALS_UPLOADS_ENABLED: "true",
    MATERIALS_DOWNLOADS_ENABLED: "true",
  },
  stdio: "ignore",
});

const prefix = `p1227-ui-${Date.now()}`;
const studentToken = crypto.randomBytes(24).toString("hex");
const adminToken = crypto.randomBytes(24).toString("hex");
let studentId = "";
let adminId = "";
let examId = "";
let materialId = "";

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

  const exam = await prisma.exam.create({
    data: {
      slug: `${prefix}-exam`,
      authorityId: auth.id,
      title: "GPSC Class 1-2 Prelims",
    },
  });
  examId = exam.id;

  const student = await prisma.user.create({
    data: {
      email: `${prefix}-student@example.test`,
      name: "Student Audit",
      role: "user",
      onboardingCompleted: true,
    },
  });
  studentId = student.id;

  const admin = await prisma.user.create({
    data: {
      email: `${prefix}-admin@example.test`,
      name: "Admin Audit",
      role: "admin",
      onboardingCompleted: true,
    },
  });
  adminId = admin.id;

  await prisma.session.createMany({
    data: [
      {
        sessionToken: studentToken,
        userId: student.id,
        expires: new Date(Date.now() + 3600_000),
      },
      {
        sessionToken: adminToken,
        userId: admin.id,
        expires: new Date(Date.now() + 3600_000),
      },
    ],
  });

  const mat = await prisma.communityMaterial.create({
    data: {
      uploaderId: student.id,
      examId: exam.id,
      title: "Indian Polity Revision Summary",
      description: "Concise constitutional articles and amendments",
      category: "NOTES",
      language: "EN",
      declaredBytes: 24576,
      actualBytes: 24576,
      sha256: crypto.createHash("sha256").update("audit-pdf").digest("hex"),
      storageKey: `sealed/${prefix}.pdf`,
      status: "APPROVED",
      scanVerdict: "CLEAN",
      retentionState: "REVIEW_REQUIRED",
      retentionDeadlineAt: new Date(Date.now() + 90 * 24 * 3600_000),
    },
  });
  materialId = mat.id;

  const browser = await chromium.launch({
    headless: true,
    executablePath:
      "/Users/dipesh/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const routes = [
    {
      name: "guest-redirect-materials",
      path: "/preparation/materials",
      w: 1440,
      h: 900,
      theme: "light",
      locale: "en",
      role: "guest",
      expectRedirectTo: "/login",
    },
    {
      name: "non-admin-deny",
      path: "/admin/materials",
      w: 1440,
      h: 900,
      theme: "light",
      locale: "en",
      role: "student",
      expectNotPath: "/admin/materials",
    },
    {
      name: "library-1440-light-en",
      path: "/preparation/materials",
      w: 1440,
      h: 900,
      theme: "light",
      locale: "en",
      role: "student",
    },
    {
      name: "library-390-mobile-gu",
      path: "/preparation/materials",
      w: 390,
      h: 844,
      theme: "light",
      locale: "gu",
      role: "student",
    },
    {
      name: "library-320-mobile",
      path: "/preparation/materials",
      w: 320,
      h: 720,
      theme: "light",
      locale: "en",
      role: "student",
    },
    {
      name: "library-768-dark",
      path: "/preparation/materials",
      w: 768,
      h: 1024,
      theme: "dark",
      locale: "en",
      role: "student",
    },
    {
      name: "upload-1440-light",
      path: "/preparation/materials/upload",
      w: 1440,
      h: 900,
      theme: "light",
      locale: "en",
      role: "student",
    },
    {
      name: "mine-390-mobile",
      path: "/preparation/materials/mine",
      w: 390,
      h: 844,
      theme: "light",
      locale: "en",
      role: "student",
    },
    {
      name: "admin-1440-light",
      path: "/admin/materials",
      w: 1440,
      h: 900,
      theme: "light",
      locale: "en",
      role: "admin",
    },
  ];

  const matrix = [];

  for (const r of routes) {
    const context = await browser.newContext({
      viewport: { width: r.w, height: r.h },
      colorScheme: r.theme,
    });

    await context.addInitScript(
      ({ theme, locale }) => {
        localStorage.setItem("examahead-theme", theme);
        localStorage.setItem("examahead-locale", locale);
      },
      { theme: r.theme, locale: r.locale }
    );

    if (r.role === "student" || r.role === "admin") {
      await context.addCookies([
        {
          name: "authjs.session-token",
          value: r.role === "admin" ? adminToken : studentToken,
          domain: "localhost",
          path: "/",
          httpOnly: true,
          sameSite: "Lax",
        },
      ]);
    }

    const page = await context.newPage();
    const consoleErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto(`${BASE_URL}${r.path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);

    const finalPath = new URL(page.url()).pathname;

    if (r.theme === "dark") {
      await page.evaluate(() => {
        document.documentElement.classList.add("dark");
        document.documentElement.style.colorScheme = "dark";
      });
      await page.waitForTimeout(150);
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );

    await page.addScriptTag({ content: axeSource });
    const axe = await page.evaluate(async () => {
      // @ts-expect-error axe global
      return await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
      });
    });

    const seriousViolations = axe.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
        targets: v.nodes.map((n) => n.target),
      }));

    await page.screenshot({
      path: path.join(OUT_DIR, `${r.name}.png`),
      fullPage: false,
    });

    matrix.push({
      name: r.name,
      path: r.path,
      w: r.w,
      h: r.h,
      theme: r.theme,
      locale: r.locale,
      role: r.role,
      finalPath,
      overflow,
      seriousViolations,
      consoleErrors,
    });

    await context.close();
  }

  await browser.close();
  fs.writeFileSync(MATRIX_PATH, JSON.stringify(matrix, null, 2));
  console.log(JSON.stringify(matrix, null, 2));
} finally {
  server.kill("SIGTERM");
  if (materialId) {
    await prisma.communityMaterial
      .deleteMany({ where: { id: materialId } })
      .catch(() => {});
  }
  if (examId) {
    await prisma.exam.deleteMany({ where: { id: examId } }).catch(() => {});
  }
  if (studentId || adminId) {
    const ids = [studentId, adminId].filter(Boolean);
    await prisma.session
      .deleteMany({ where: { userId: { in: ids } } })
      .catch(() => {});
    await prisma.user
      .deleteMany({ where: { id: { in: ids } } })
      .catch(() => {});
  }
  await prisma.$disconnect();
}
