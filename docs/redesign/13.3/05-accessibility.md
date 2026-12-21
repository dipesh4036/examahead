# Phase 13.3 — Accessibility

- **Active Indicator:** `aria-current="page"` on active `<Link>` items with `#E5F4EF` background, `#00675B` text/icon, and `3px` right-side bar.
- **Landmarks:** `<aside aria-label="Primary sidebar navigation">`, `<nav aria-label="Breadcrumb">`, `<nav aria-label="Mobile bottom navigation">`, `<main>`.
- **Drawer A11y (`@base-ui/react/dialog`):** Modal focus trap, `Escape` key closes drawer, focus restores to the `Open navigation menu` button, background scroll locked while open, and automatic close on route change.
- **Touch Targets & Labels:** All navigation links, drawer triggers, and header actions maintain `min-h-11` (`44px`) and explicit `aria-label` attributes on icon-only/compact mobile states.
