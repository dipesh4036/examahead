# Phase 13.4 — Responsive Behavior

- **`260px` (`dashboard-260.png`):** Stacked `Apply by` metadata inside the `54px` + `1fr` row, wrapping controls, zero horizontal overflow (`scrollWidth: 260`).
- **`320px` & `390px` (`dashboard-320.png`, `dashboard-390.png`, `dashboard-390-detail.png`):** 3-column list (`Published | Post & Board | Apply by`) with short `30 Dec` dates; tapping any row opens the full-screen detail dialog with `Back to Recruitments` restoring `window.scrollY`.
- **`768px` (`dashboard-768.png`):** Compact `195px` sidebar + single-column list + full-screen mobile detail on tap.
- **`1024px`, `1440px`, `2560px` (`dashboard-1024.png`, `dashboard-1440.png`, `dashboard-2560.png`):** `228px` sidebar + `56fr / 44fr` master-detail grid with `24px` gap and sticky right detail panel (`max-w-5xl` container at `2560px`).
