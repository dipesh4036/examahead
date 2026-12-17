# Phase 12.2.2 — Deep Teal Design System & Contrast Matrix

**Source of Truth:** `src/config/design-tokens.ts` ↔ `src/app/globals.css` ↔ `DESIGN.md`  
**Theme Persistence:** `src/components/providers/theme-provider.tsx` (`localStorage` key `"theme"`, `defaultTheme="system"`, `root.style.colorScheme = resolved`) + `src/app/layout.tsx` (`suppressHydrationWarning` + pre-paint inline theme script).

---

## 1. Semantic Light & Dark Color Tokens

| Semantic Role | Light | Dark | Computed Contrast (Target / Result) |
|---|---|---|---|
| `background` / `foreground` | `#F5F8F7` / `#172B29` | `#101B19` / `#E6F0ED` | **13.90:1** (L), **15.13:1** (D) |
| `card` / `card-foreground` | `#FFFFFF` / `#172B29` | `#172724` / `#E6F0ED` | **14.85:1** (L), **13.35:1** (D) |
| `muted-foreground` (vs bg / card) | `#425B56` | `#A9C0B9` | **6.87:1 / 7.34:1** (L), **9.16:1 / 8.08:1** (D) |
| `secondary-meta` (vs bg / card) | `#506B65` | `#A9C0B9` | **5.41:1 / 5.78:1** (L), **9.16:1 / 8.08:1** (D) |
| `primary` / `primary-foreground` | `#145D56` / `#FFFFFF` | `#80D5C3` / `#102320` | **7.69:1** (L), **9.53:1** (D) |
| `brand-gradient` / `fg` | `#145D56 → #22776C` / `#FFFFFF` | `#145D56 → #22776C` / `#FFFFFF` | **7.69:1 → 5.35:1** (across both endpoints) |
| `link` (vs bg) | `#145D56` | `#80D5C3` | **7.20:1** (L), **10.25:1** (D) |
| `border` / `border-subtle` | `#DCE5E2` / `#E7EEEC` | `#304641` / `#243732` | Decorative 1px hairlines |
| `control-border` / `input` | `#718982` | `#78948B` | **3.51:1 / 3.75:1** (L), **5.37:1 / 4.74:1** (D) (`>= 3:1`) |
| `success` / `fg` | `#EEF8EF` / `#166534` | `#1D3429` / `#86EFAC` | **6.56:1** (L), **9.49:1** (D) |
| `warning` / `fg` | `#FEF7E0` / `#7C4D0E` | `#332611` / `#FCD34D` | **6.70:1** (L), **10.21:1** (D) |
| `danger` / `fg` | `#FFF0EF` / `#A12828` | `#372126` / `#FCA5A5` | **6.65:1** (L), **7.86:1** (D) |

## 2. Deprecated Aliases & Legacy Consumers

- `--brass`, `--brass-foreground`, `--brass-text` in `globals.css` and `design-tokens.ts` are retained as `@deprecated` aliases mapped to Deep Teal (`#145D56` light / `#80D5C3` dark) so existing feature consumers (`exam-calendar.tsx`, `recommended-jobs.tsx`, `notifications-view.tsx`, `applications-view.tsx`, `updates-feed-view.tsx`, `job-details-view.tsx`, `exam-hub-view.tsx`, `login-view.tsx`, `profile-view.tsx`, `documents-checklist-view.tsx`) immediately render Deep Teal without breakage.
- **Removal Phase:** Phases 12.2.4–12.2.8 will replace remaining `text-brass-text` / `bg-brass` usages with semantic `text-primary` / `bg-accent` / `badge` variants.

## 3. Typography, Spacing & Future Shell Tokens

- **Fonts (`src/lib/fonts.ts`):** `Geist` (`--font-sans`), `Noto Sans Gujarati` (`--font-gujarati`, `line-height: 1.72` on `:lang(gu)`), `Geist Mono` (`--font-mono`, technical identifiers only), `Instrument Serif` (`--font-serif`, reserved).
- **Shell Dimension Tokens (Phase 12.2.3 targets only):** `--shell-sidebar-width: 14.25rem` (`228px`), `--shell-topbar-height: 3.75rem` (`60px`), `--shell-content-max: 80rem` (`1280px`), `--shell-rail-width: 18.75rem` (`300px`).
