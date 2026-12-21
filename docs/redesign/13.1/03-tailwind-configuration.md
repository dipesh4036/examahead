# Phase 13.1 — Tailwind CSS v4 Configuration

## Files Created / Updated
- `postcss.config.mjs`: Configures `@tailwindcss/postcss` as the sole PostCSS plugin per official Tailwind v4 Next.js guide.
- `src/app/globals.css`: Imports `@import "tailwindcss";`, `@custom-variant dark (&:is(.dark *));`, `@theme inline` token mappings, and `:root` / `.dark` semantic CSS variables required by ReUI primitives (`--background`, `--foreground`, `--card`, `--muted`, `--border`, `--primary`, `--secondary`, `--destructive`, `--info`, `--success`, `--warning`, `--invert`, `--focus`).
- `src/app/layout.tsx`: Imports `./globals.css` with no `ThemeProvider`, custom fonts, or visual wrappers.
- `next.config.ts`: Removed obsolete `turbopack.rules["*.css"]` (`@tailwindcss/turbopack`) so Next.js 16.5.1 uses `postcss.config.mjs`.

## Restrictions Observed
- No `tailwind.config.*` legacy config created.
- No custom brand colors, custom typography, dark mode toggle, or animations added.
