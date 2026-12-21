# Phase 13.0 — ReUI Foundation

- **Registry:** `@reui` (`https://reui.io/r/{style}/{name}.json`, `base-nova` Base UI flavor in `components.json`).
- **Active ReUI Components:**
  - `src/components/reui/frame.tsx` (`Frame`, `FrameHeader`, `FrameTitle`, `FrameDescription`, `FramePanel`, `FrameFooter`)
  - `src/components/reui/badge.tsx` (`Badge` with Deep Teal semantic variants `neutral`, `teal`, `info`, `success`, `warning`, `danger`)
  - `src/components/reui/alert.tsx` (`Alert`, `AlertTitle`, `AlertDescription`)
- **Theme Tokens:** Deep Teal light (`#F5F8F7` / `#FFFFFF` / `#172B29` / `#145D56`) and dark (`#101B19` / `#172724` / `#E6F0ED` / `#80D5C3`) synchronized between `src/config/design-tokens.ts` and `src/app/globals.css`.
- **Placeholders Added:**
  - `src/features/dashboard/components/dashboard-placeholder.tsx` (used by `/dashboard`, preserving `ProtectedGate` and `getDashboardHomeFeeds`).
  - `src/app/design-system/page.tsx` (minimal ReUI token/badge check, `noindex`).
