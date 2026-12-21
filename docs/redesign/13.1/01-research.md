# Phase 13.1 — Official Documentation Research

## Sources Reviewed
- `https://reui.io/docs`
- `https://reui.io/docs/get-started`
- `https://reui.io/docs/registry`
- `https://reui.io/docs/styling`
- `https://tailwindcss.com/docs/installation/framework-guides/nextjs`

## Compatibility Findings
- **Next.js `16.5.1` (Turbopack) + React `19.3.1` + TypeScript `^5` + Bun `1.2.5`:** Fully compatible with Tailwind CSS v4 via `@tailwindcss/postcss` and `postcss.config.mjs`.
- **Stale `next.config.ts` Rule Removed:** `next.config.ts` previously contained a `turbopack.rules` entry referencing `@tailwindcss/turbopack`. Removing it restored standard PostCSS-based Tailwind v4 processing in Next.js 16.5.1 Turbopack.
- **ReUI Registry (`base-nova`):** Verified `https://reui.io/r/{style}/{name}.json` resolves `badge.json`, `alert.json`, and `frame.json` for `base-nova`, using `@base-ui/react`, `class-variance-authority`, and `cn` without Radix UI or stock shadcn UI components.
- **ReUI Styling (`reui.io/docs/styling`):** Uses Tailwind v4 `@import "tailwindcss";` with `@theme inline` and semantic CSS variables (`--info`, `--success`, `--warning`, `--destructive-foreground`, `--invert`, `--focus` and their `-foreground` pairs).
