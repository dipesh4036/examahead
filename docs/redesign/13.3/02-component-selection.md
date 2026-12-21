# Phase 13.3 — Component Selection

## Installed / Used Primitives
- **Tailwind CSS v4 + Phase 13.2 Semantic Tokens** (`src/app/globals.css`)
- **Base UI (`@base-ui/react/dialog`)**: Used in `src/components/layout/mobile-drawer.tsx` for native `Escape` handling, focus trapping, focus restoration, and background scroll locking.
- **Lucide React (`lucide-react`)**: `18px` (`size-[18px]`) navigation icons, `20px` (`size-5`) header/drawer triggers, `16px` (`size-4`) header action/breadcrumb icons.
- **Native Semantic HTML**: `<aside>`, `<header>`, `<nav>`, `<main>`, `<button>`, `<a>` (`next/link`).

## Avoided
- No stock shadcn UI components (`button`, `sheet`, `separator`) installed.
- No additional UI libraries added.
