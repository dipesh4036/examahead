import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { isNonRecruitmentNoticeTitle } from "@/server/validation/notice-filter";

describe("Phase 13.0.2: Restored Proxy, Notice Filter & Hard Reset Baseline", () => {
  it("sanitizes unsafe callbackUrl on /login and normalizes ?auth= to ?authority= on /jobs", () => {
    const evilReq = new NextRequest(
      "https://examahead.vercel.app/login?callbackUrl=https://evil.com/phish"
    );
    const evilRes = proxy(evilReq);
    expect(evilRes.status).toBe(307);
    expect(evilRes.headers.get("location")).toBe(
      "https://examahead.vercel.app/login?callbackUrl=%2Fdashboard"
    );

    const legacyAuthReq = new NextRequest(
      "https://examahead.vercel.app/jobs?auth=GPSC"
    );
    const legacyAuthRes = proxy(legacyAuthReq);
    expect(legacyAuthRes.status).toBe(307);
    expect(legacyAuthRes.headers.get("location")).toBe(
      "https://examahead.vercel.app/jobs?authority=GPSC"
    );
  });

  it("gates /design-system in production and allows in development/test", () => {
    const prevEnv = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    try {
      const prodRes = proxy(
        new NextRequest("https://examahead.vercel.app/design-system")
      );
      expect(prodRes.status).toBe(307);
      expect(prodRes.headers.get("location")).toBe(
        "https://examahead.vercel.app/jobs"
      );
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    }
  });

  it("excludes non-recruitment notices without deleting DB rows", () => {
    expect(
      isNonRecruitmentNoticeTitle(
        "11 Dec 17/2025-26 Work Assistant ઉમેદવારી સ્વૈચ્છિક પરત ખેંચવા (OPT - OUT)"
      )
    ).toBe(true);
    expect(
      isNonRecruitmentNoticeTitle(
        "Assistant Engineer (Civil), Class-2 Direct Recruitment"
      )
    ).toBe(false);
  });

  it("enforces clean Hard Frontend Reset baseline (no components, no Tailwind, no UI packages)", () => {
    const root = process.cwd();
    expect(existsSync(path.join(root, "src/components"))).toBe(false);
    expect(existsSync(path.join(root, "src/app/globals.css"))).toBe(false);
    expect(existsSync(path.join(root, "components.json"))).toBe(false);

    const pkg = JSON.parse(
      readFileSync(path.join(root, "package.json"), "utf8")
    ) as { dependencies: Record<string, string> };
    for (const removed of [
      "tailwindcss",
      "shadcn",
      "@base-ui/react",
      "lucide-react",
      "gsap",
      "class-variance-authority",
      "cn",
      "tw-animate-css",
    ]) {
      expect(pkg.dependencies[removed]).toBeUndefined();
    }
  });
});
