# Phase 13.2 — Spacing and Geometry

## Spacing Foundation
- Strict `4px` spacing grid: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64px` via Tailwind utility scale (`gap-1`..`gap-16`, `p-1`..`p-16`).

## Border Radius (`@theme inline`)
- Small (`--radius-sm`): `4px`
- Controls (`--radius-md` / `--radius`): `6px`
- Panels (`--radius-lg`): `10px`
- Dialogs (`--radius-xl`): `12px`

## Borders, Shadows, Icons & Touch Targets
- Borders: `1px` (`border-border` / `border-input`).
- Shadows: minimal/none on flat surfaces; functional only when floating overlays require separation.
- Icon sizes (`lucide-react`): `16px` (`size-4`), `18px` (`size-[18px]`), `20px` (`size-5`), `24px` (`size-6`).
- Interactive controls: minimum `44px` (`min-h-11`) touch target height.
