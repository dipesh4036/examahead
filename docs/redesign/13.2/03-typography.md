# Phase 13.2 — Typography

## Font Loading (`src/app/layout.tsx`)
- **English:** `Inter` via `next/font/google` (`--font-inter`, weights `400, 500, 600, 700`, `display: "swap"`).
- **Gujarati:** `Noto_Sans_Gujarati` via `next/font/google` (`--font-noto-gujarati`, weights `400, 500, 600, 700`, `display: "swap"`).
- `--font-sans` stacks `var(--font-inter), var(--font-noto-gujarati), system-ui, -apple-system, sans-serif`.

## Scale (`src/app/globals.css`)
| Role | Class | Mobile (`<768px`) | Desktop (`>=768px`) |
| --- | --- | --- | --- |
| Page heading | `.type-page-heading` | `26px / 34px` (`700`) | `32px / 40px` (`700`) |
| Section heading | `.type-section-heading` | `18px / 26px` (`600`) | `20px / 28px` (`600`) |
| Job title | `.type-job-title` | `15px / 22px` (`600`) | `16px / 24px` (`600`) |
| Body | `.type-body` | `14px / 22px` (`400`) | `14px / 22px` (`400`) |
| Metadata | `.type-meta` | `13px / 20px` (`400`) | `13px / 20px` (`400`) |
| Caption | `.type-caption` | `12px / 18px` (`400`) | `12px / 18px` (`400`) |

- `.tabular-nums` (`font-variant-numeric: tabular-nums`) is used for dates, advertisement numbers, and vacancy counts.
- Generous line-heights (`22px` on `14px` body) prevent Gujarati ascender/matra clipping.
