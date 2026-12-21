# Phase 13.2 — Color System

Implemented in `src/app/globals.css` via Tailwind CSS v4 `@theme inline` and `:root` semantic custom properties.

## Core Tokens & WCAG AA Contrast
| Token | Value | Contrast Pair | Ratio |
| --- | --- | --- | --- |
| `--primary` | `#00675B` | `#FFFFFF` on `#00675B` | `6.79:1` |
| `--background` | `#F6F8F7` | `#182F32` on `#F6F8F7` | `13.20:1` |
| `--card` (Surface) | `#FFFFFF` | `#182F32` on `#FFFFFF` | `14.08:1` |
| `--foreground` | `#182F32` | On `#FFFFFF` / `#F6F8F7` | `14.08:1` / `13.20:1` |
| `--muted-foreground` | `#536563` | On `#FFFFFF` / `#F6F8F7` | `6.16:1` / `5.77:1` |
| `--border` | `#DCE4E2` | Structural divider | `—` |
| `--selected` / `--accent` | `#E5F4EF` | `#182F32` / `#00675B` on `#E5F4EF` | `12.42:1` / `5.99:1` |
| `--urgent-foreground` | `#A34011` | On `#FFFFFF` / `#F6F8F7` | `6.37:1` / `5.97:1` |

## Interactive & Status Tokens
- `--primary-hover`: `#00544A`, `--primary-active`: `#00453D`
- `--hover`: `#EEF3F1`, `--active`: `#E0EAE6`
- `--disabled`: `#E8EEEC`, `--disabled-foreground`: `#667876`
- `--ring` / `--focus`: `#00675B` (`6.79:1` on `#FFFFFF`)
- `--input`: `#768C88` (darkened for WCAG 2.2 SC 1.4.11 non-text UI border contrast)
- `--success`: `#15803D`, `--success-foreground`: `#0F5E3C`
- `--warning`: `#B45309`, `--warning-foreground`: `#78350F` (adjusted from `#D97706` after `axe-core` flagged solid white-on-warning contrast)
- `--destructive`: `#B42318`, `--destructive-foreground`: `#8F1C14`
- `--info`: `#1D4ED8`, `--info-foreground`: `#1E40AF`
