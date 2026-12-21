# Phase 13.3 — Responsive Behavior

- **`260px` – `767px` (Mobile):**
  - Desktop sidebar hidden (`hidden md:flex`).
  - Sticky compact header (`min-h-14`) with `44x44px` menu trigger, `ExamAhead` wordmark, and `Sign in` / `Sign out` control.
  - Fixed 5-column bottom navigation (`Home`, `Jobs`, `Updates`, `Calendar`, `More`) with `pb-[env(safe-area-inset-bottom)]`.
  - `PageContainer` includes `pb-24` so content is never obscured behind the fixed bottom bar.
  - `MobileDrawer` (`w-[min(280px,88vw)]`) exposes all primary, explore, workspace, and admin destinations.
- **`768px` – `1023px` (Tablet):**
  - Compact sticky desktop sidebar (`195px`), bottom nav hidden.
- **`1024px` – `2560px` (Laptop / Desktop / QHD):**
  - Full sticky desktop sidebar (`228px`) and `max-w-5xl` centered `PageContainer` preventing excessive line-length stretching at `2560px`.
