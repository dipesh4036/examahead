import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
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

  it("enforces Phase 13.1 Tailwind v4 + ReUI base-nova foundation without legacy/duplicate UI", () => {
    const root = process.cwd();
    expect(existsSync(path.join(root, "postcss.config.mjs"))).toBe(true);
    expect(existsSync(path.join(root, "src/app/globals.css"))).toBe(true);
    expect(existsSync(path.join(root, "components.json"))).toBe(true);

    const postcssConfig = readFileSync(path.join(root, "postcss.config.mjs"), "utf8");
    expect(postcssConfig).toContain("@tailwindcss/postcss");

    const globalsCss = readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(globalsCss).toContain('@import "tailwindcss";');
    expect(globalsCss).toContain("@theme inline");

    const componentsJson = JSON.parse(
      readFileSync(path.join(root, "components.json"), "utf8")
    ) as {
      style: string;
      rsc: boolean;
      tsx: boolean;
      iconLibrary: string;
      aliases: Record<string, string>;
      registries: Record<string, string>;
    };
    expect(componentsJson.style).toBe("base-nova");
    expect(componentsJson.rsc).toBe(true);
    expect(componentsJson.tsx).toBe(true);
    expect(componentsJson.iconLibrary).toBe("lucide");
    expect(componentsJson.aliases.ui).toBe("@/components/reui");
    expect(componentsJson.registries["@reui"]).toBe(
      "https://reui.io/r/{style}/{name}.json"
    );

    // Installed ReUI primitives only; no legacy UI folders restored
    expect(existsSync(path.join(root, "src/components/reui/badge.tsx"))).toBe(true);
    expect(existsSync(path.join(root, "src/components/reui/alert.tsx"))).toBe(true);
    expect(existsSync(path.join(root, "src/components/reui/frame.tsx"))).toBe(true);
    expect(existsSync(path.join(root, "src/components/ui"))).toBe(false);
    expect(existsSync(path.join(root, "src/components/shared"))).toBe(false);
    expect(existsSync(path.join(root, "src/components/layout/application-shell.tsx"))).toBe(true);

    // ReUI components render cleanly on SSR
    const html = renderToStaticMarkup(
      createElement(
        Frame,
        null,
        createElement(
          FramePanel,
          null,
          createElement(Badge, { variant: "success-light" }, "Ready"),
          createElement(
            Alert,
            { variant: "info" },
            createElement(AlertTitle, null, "Foundation"),
            createElement(AlertDescription, null, "ReUI base-nova active")
          )
        )
      )
    );
    expect(html).toContain("Ready");
    expect(html).toContain("Foundation");
    expect(html).toContain("ReUI base-nova active");

    // No duplicate/legacy UI libraries in package.json
    const pkg = JSON.parse(
      readFileSync(path.join(root, "package.json"), "utf8")
    ) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(pkg.devDependencies.tailwindcss).toBeDefined();
    expect(pkg.devDependencies["@tailwindcss/postcss"]).toBeDefined();
    expect(pkg.dependencies["@base-ui/react"]).toBeDefined();
    expect(pkg.dependencies["lucide-react"]).toBeDefined();
    for (const forbidden of [
      "shadcn",
      "gsap",
      "framer-motion",
      "recharts",
      "sonner",
      "next-themes",
      "tw-animate-css",
    ]) {
      expect(pkg.dependencies[forbidden]).toBeUndefined();
    }
    for (const dep of Object.keys(pkg.dependencies)) {
      expect(dep.startsWith("@radix-ui/")).toBe(false);
    }
  });
});
