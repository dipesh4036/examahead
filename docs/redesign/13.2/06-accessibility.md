# Phase 13.2 — Accessibility (WCAG 2.2 AA)

- **Contrast (SC 1.4.3):** All text and semantic status pairs meet >= `4.5:1` (`--foreground` `14.08:1`, `--muted-foreground` `6.16:1`, `--primary` `6.79:1`, `--urgent-foreground` `6.37:1`).
- **Non-Text Contrast (SC 1.4.11):** Interactive input borders use `--input: #768C88` and focus indicators use `--ring: #00675B`.
- **Keyboard Focus (SC 2.4.7 / 2.4.13):** Global `:focus-visible` rule applies `2px solid var(--ring)` with `outline-offset: 2px`.
- **Target Size (SC 2.5.8 / 2.5.5):** Primary buttons and form controls target `min-h-11` (`44px`).
- **Overflow Prevention:** `html, body { overflow-x: clip; }` prevents horizontal scrolling across `320px`–`1440px`.
- **Automated Audit:** `axe-core` reported `0` violations across `320px`, `390px`, `768px`, `1024px`, and `1440px`.
