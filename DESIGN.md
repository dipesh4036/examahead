# ExamAhead — Design System (`DESIGN.md`)

**Direction:** Modern Academic Workbench (Refined Forest & Brass)  
**Mode:** Operate (primary app UI), Read (notices & syllabus), Persuade (reserved for future landing page)

## 1. Identity & Positioning
- **Brand:** ExamAhead
- **Tagline:** Know what's next. Prepare better.
- **Audience:** Gujarat government exam aspirants (English & Gujarati equally).
- **Personality:** Quiet academic workbench — clear tables, predictable controls, restrained accents, subtle dividers, and precise typography.
- **Independence:** Independent platform — never use government seals, official emblems, or imply official affiliation.
- **Brand Assets:** `public/brand/` (`favicon.svg`, `logo-light.svg`, `logo-dark.svg`, `logo-mono-dark.svg`, `logo-mono-light.svg`) and `src/components/brand/` (`ExamAheadLogo`, `StepwellArchMotif`).

## 2. Color System — Single Source of Truth
Synchronized between `src/config/design-tokens.ts` and `src/app/globals.css` (verified by automated WCAG 2.2 AA & token-sync tests).

| Semantic Role | Light | Dark | Role |
|---|---|---|---|
| `background` | `#F7F5EE` | `#0F1612` | Canvas |
| `card` / `popover` | `#FCFBF7` | `#16201B` | Elevated surface |
| `sidebar` / `secondary` | `#EFECE2` / `#EAECE2` | `#121B16` / `#1D2922` | Navigation & secondary surface |
| `foreground` | `#1B2620` | `#ECEAE0` | Primary ink |
| `muted-foreground` | `#4A5850` | `#A3B0A6` | Secondary ink |
| `primary` / `fg` | `#233B2E` / `#FCFBF7` | `#C8B07A` / `#151E19` | Primary actions |
| `primary-hover` | `#192C22` | `#D7C394` | Primary hover |
| `brass` / `brass-text` | `#B59B62` / `#6D5829` | `#B59B62` / `#D7C394` | Subtle accent & accessible brass text |
| `link` | `#1E4D3B` | `#D7C394` | Inline links |
| `border` / `border-subtle` | `#D8DDD1` / `#E6E8DE` | `#27362E` / `#1F2C25` | Hairline dividers |
| `control-border` / `input` | `#768278` | `#6D7D72` | 3:1+ accessible input/control boundaries |
| `selected` / `hover` / `active` | `#E4EAE3` / `#E9ECE3` / `#DCE2D7` | `#24342B` / `#1F2D25` / `#293A30` | Interactive states |
| `disabled` / `fg` | `#E8EAE2` / `#5D6B62` | `#1B2620` / `#8A988E` | Disabled controls |
| `skeleton` / `overlay` | `#E4E6DC` / `rgba(27,38,32,0.45)` | `#223028` / `rgba(9,14,11,0.65)` | Loading & modal backdrop |
| `success` / `fg` | `#E7F2EB` / `#1D5435` | `#173123` / `#8CE0AE` | Eligible / Open / Verified |
| `warning` / `fg` | `#FBF4DF` / `#785212` | `#332914` / `#F2C97D` | Needs review / Closing soon |
| `danger` / `fg` | `#FCEBEC` / `#991B1B` | `#391B1E` / `#F5A3A3` | Not eligible / Cancelled / Error |
| `info` / `fg` | `#E9F0EC` / `#1E4636` | `#1A2B22` / `#C4D9CB` | Upcoming / Informational |

## 3. Typography (Fixed Rem Scale)
Configured in `src/lib/fonts.ts` via `next/font/google`:
- **Geist Sans** (`--font-sans`): All UI headings, controls, labels, tables, and body copy.
  - Page Title (`H1`): `28px / 1.25` desktop, `24px / 1.3` mobile (`font-semibold`, `-0.02em`)
  - Section Title (`H2`): `20px / 1.4` (`font-semibold`, `-0.015em`)
  - Group Heading (`H3`): `16px / 1.5` (`font-semibold`)
  - Body: `14–16px / 1.5`
  - Metadata: `12–13px / 1.5`
- **Instrument Serif** (`--font-serif`): Reserved for limited editorial/brand moments outside dense UI.
- **Noto Sans Gujarati** (`--font-gujarati`): Gujarati content with `1.72` line height and no artificial letter spacing.
- **Geist Mono** (`--font-mono`, `tabular-nums`): Advertisement numbers, dates, vacancies, fees, and salary figures only.

## 4. Geometry, Density & Motion
- **Spacing:** 4px base scale (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`).
- **Controls:** Desktop `36–40px` (`h-9`/`h-10`), mobile touch target `44px` (`min-h-11`), `6px` radius.
- **Radii:** `4px` small, `6px` controls, `8px` panels/cards, `12px` dialogs/sheets; pill only for genuine status chips.
- **Anti-Patterns:** No nested cards, no tracked-uppercase table heads or eyebrow kickers, no `transition: all`, no glued arrow characters (`->`), no AI sparkle icons, no fabricated placeholder values.
- **Motion:** `150ms` opacity/color/transform transitions; reduced-motion preserves essential color/opacity state feedback while removing decorative motion.
