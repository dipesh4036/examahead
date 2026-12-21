# Phase 13.0 — UI & Dependency Inventory

- **Backup Branch:** `backup/pre-phase-13.0` (at `aff8f50`)
- **Cleanup Branch:** `chore/phase-13.0-ui-cleanup`
- **Preserved Layout & Shell:** `app-sidebar.tsx`, `app-header.tsx`, `application-shell.tsx`, `server-application-shell.tsx`, `mobile-navigation.tsx`, `primitives.tsx`, `shell-capabilities-context.tsx`, `theme-toggle.tsx`, `theme-provider.tsx`, `brand/logo.tsx`.
- **ReUI Components (`src/components/reui/`):** `alert.tsx`, `badge.tsx`, `frame.tsx`.
- **Retained Base UI / shadcn Primitives (`src/components/ui/`):** `button`, `checkbox`, `dialog`, `input`, `pagination`, `popover`, `select`, `sheet`, `skeleton`, `table`, `tabs`, `tooltip` (all actively imported by shell/auth/materials/feature views).
- **Removed Package:** `gsap` (`^3.15.1`) — only used by removed `src/lib/motion.ts` and `design-system-preview.tsx`.
