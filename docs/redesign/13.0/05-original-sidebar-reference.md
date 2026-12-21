# Phase 13.0 — Original Sidebar Reference

Preserved in `src/components/layout/app-sidebar.tsx`, `src/components/layout/mobile-navigation.tsx`, `src/components/layout/application-shell.tsx`, and `src/config/navigation.ts`:
- **Dimensions:** Expanded desktop width `228px` (`--shell-sidebar-width: 14.25rem`), collapsed/tablet (`md:`) icon-rail width `64px` (`md:w-16`), top bar `56px` mobile / `64px` desktop (`h-14 md:h-16`).
- **Spacing & Geometry:** Nav item `min-h-9 rounded-lg px-2.5 py-1.5 gap-2.5`, icon `size-[18px]`, active state `bg-selected text-selected-foreground font-medium`, hover `hover:bg-hover`.
- **Interaction Behavior:**
  - Primary desktop items (`Home`, `Jobs`, `Updates`, `Calendar`, `Study` when onboarded) + secondary groups (`workspace`, `prepare`, `admin`) filtered strictly by `authenticated`, `onboardingCompleted`, and `isAdmin`.
  - Collapsible toggle persisted in `DashboardProvider`, `Tooltip` shown when collapsed on desktop, `aria-label` always present on user profile footer link for tablet (`768px`) accessibility.
  - Mobile (`< md`): bottom navigation bar (`Home`, `Jobs`, `Calendar`, `Study`, `More` sheet).
