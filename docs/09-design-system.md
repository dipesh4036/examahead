# 09 — ExamAhead Design System

## Overview
ExamAhead uses a **Forest & Brass** editorial-productivity design system built on Next.js, Tailwind CSS v4, `@base-ui/react`, Lucide icons, and GSAP.

## Architecture & File Map
- `src/config/design-tokens.ts` — Canonical token definitions, typography scale, and layout constants.
- `src/lib/fonts.ts` — Self-hosted `Instrument Serif`, `Geist`, `Geist Mono`, and `Noto Sans Gujarati` loaders.
- `src/lib/motion.ts` — GSAP reveal helpers with `prefers-reduced-motion` guard.
- `src/app/globals.css` — Light/Dark CSS custom properties, `@theme inline` mappings, Gujarati line-height, and browser surface styling (`::selection`, `caret-color`, `overflow-x: clip`).
- `public/brand/` — SVG brand marks (`favicon.svg`, `logo-light.svg`, `logo-dark.svg`, `logo-mono-dark.svg`, `logo-mono-light.svg`).
- `src/components/brand/` — `ExamAheadLogo` and `StepwellArchMotif`.
- `src/components/ui/` — Customized Base UI primitives (`button`, `input`, `select`, `checkbox`, `radio-group`, `tabs`, `dialog`, `sheet`, `tooltip`, `popover`, `table`, `pagination`, `card`, `badge`, `skeleton`).
- `src/components/layout/` — `AppShell`, `ThemeToggle`, `PageContainer`, `PageHeader`, `Section`.
- `src/components/shared/` — Domain components (`JobCard`, `ExamCard`, `ExamCalendarList`, `RecruitmentTimeline`, `NotificationItem`, `DocumentLink`, `EligibilityBadge`, `RecruitmentStatusBadge`, `DataTrustBadge`, `DeadlineIndicator`, `EmptyState`, `LoadingState`, `ErrorState`).
- `src/app/design-system/page.tsx` — Development-only `/design-system` playground (`noindex`).

## Verification
Run typecheck, lint, production build, and multi-viewport browser checks (`1440px`, `1024px`, `768px`, `390px`, `360px`) in both Light and Dark modes and English/Gujarati locales.
