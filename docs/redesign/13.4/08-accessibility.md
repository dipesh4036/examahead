# Phase 13.4 — Accessibility

- **Automated `axe-core`:** `0` violations across all 7 viewports (`260px`, `320px`, `390px`, `768px`, `1024px`, `1440px`, `2560px`).
- **Landmarks & Semantics:** `<main>`, `<section aria-label="Recruitment list">`, `<aside aria-label="Selected recruitment details">`, `role="tablist"` / `role="tab"` with `aria-selected`, `aria-current="true"` on selected list row.
- **Touch Targets & Focus:** `min-h-11` (`44px`) on all inputs, tabs, select, save/retry/clear buttons, and mobile back button; `:focus-visible` `2px` `#00675B` outline.
- **Expandable Sections:** Native `<details>` / `<summary>` for secondary detail blocks.
