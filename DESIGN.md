# ExamAhead — Design System (`DESIGN.md`)

**Direction:** Student-First Deep Teal Workbench (Chronicle-inspired quiet typography, 1px borders, restrained surfaces)
**Mode:** Operate (primary app UI), Read (notices & syllabus), Persuade (reserved for future landing page)

## 1. Identity & Positioning
- **Brand:** ExamAhead
- **Tagline:** Know what's next. Prepare better.
- **Audience:** Gujarat government exam aspirants (English & Gujarati equally).
- **Personality:** Quiet, student-first academic companion — clear lists, predictable controls, restrained Deep Teal accents, 1px hairline dividers, and readable typography.
- **Independence:** Independent platform — never use government seals, official emblems, or imply official affiliation.
- **Brand Assets (Pending Phase 12.2.2 Gemini Approval):** Current assets in `public/brand/` (`favicon.svg`, `logo-light.svg`, `logo-dark.svg`, `logo-mono-dark.svg`, `logo-mono-light.svg`) and `src/components/brand/logo.tsx` are preserved untouched until the owner approves a Gemini Nano Banana Pro concept.

## 2. Color System — Single Source of Truth
Synchronized between `src/config/design-tokens.ts` and `src/app/globals.css` (verified by `phase11-3-design-system.test.ts`).

| Semantic Role | Light | Dark | Role |
|---|---|---|---|
| `background` | `#F5F8F7` | `#101B19` | Canvas |
| `card` / `popover` / `sidebar` | `#FFFFFF` | `#172724` | Elevated & navigation surfaces |
| `foreground` | `#172B29` | `#E6F0ED` | Primary ink |
| `muted-foreground` | `#425B56` | `#A9C0B9` | Secondary ink |
| `secondary-meta` | `#506B65` | `#A9C0B9` | Tertiary metadata |
| `primary` / `fg` | `#145D56` / `#FFFFFF` | `#80D5C3` / `#102320` | Primary actions & links |
| `primary-hover` | `#0F4A44` | `#9BE0D2` | Primary hover |
| `brand-gradient` | `#145D56 → #22776C` (`#FFFFFF` label) | `#145D56 → #22776C` (`#FFFFFF` label) | Approved primary CTA, selected nav & optional brand mark only |
| `link` | `#145D56` | `#80D5C3` | Inline links |
| `border` / `border-subtle` | `#DCE5E2` / `#E7EEEC` | `#304641` / `#243732` | 1px hairline dividers |
| `control-border` / `input` | `#718982` | `#78948B` | 3:1+ accessible input/control boundaries |
| `selected` / `hover` / `active` | `#E3F0ED` / `#EDF3F1` / `#DCEAE6` | `#203C35` / `#21332F` / `#273E39` | Interactive states |
| `disabled` / `fg` | `#E8EEEC` / `#506B65` | `#172724` / `#8FA8A0` | Disabled controls |
| `skeleton` / `overlay` | `#E4ECE9` / `rgba(23,43,41,0.45)` | `#21332F` / `rgba(10,18,16,0.7)` | Loading & modal backdrop |
| `success` / `fg` | `#EEF8EF` / `#166534` | `#1D3429` / `#86EFAC` | Eligible / Open |
| `warning` / `fg` | `#FEF7E0` / `#7C4D0E` | `#332611` / `#FCD34D` | Needs review / Closing soon |
| `danger` / `fg` | `#FFF0EF` / `#A12828` | `#372126` / `#FCA5A5` | Not eligible / Cancelled / Error |
| `info` / `fg` | `#E3F0ED` / `#145D56` | `#203C35` / `#80D5C3` | Upcoming / Informational |

## 3. Typography (Fixed Rem Scale)
Configured in `src/lib/fonts.ts` via `next/font/google`:
- **Geist Sans** (`--font-sans`): All UI headings, controls, labels, tables, and body copy.
  - Page Title (`H1`): `28–30px / 1.25–1.35` desktop, `24–26px / 1.3` mobile (`font-semibold`)
  - Section Title (`H2`): `17–18px / 1.4` (`font-semibold`)
  - Recruitment / List Title (`H3`): `15–16px / 1.45` (`font-semibold`)
  - Body: `14–16px / 1.5–1.65`
  - Labels: `13–14px / 1.45` (`font-medium`)
  - Metadata: `13px / 1.5`
  - Inputs: `14–16px` desktop, `>= 16px` mobile (prevents iOS Safari auto-zoom)
- **Noto Sans Gujarati** (`--font-gujarati`): Gujarati body `15–16px` (`16px` mobile), `1.55–1.72` line height, no artificial letter spacing or uppercase styling.
- **Geist Mono** (`--font-mono`, `tabular-nums`): Code and technical identifiers (advertisement numbers) only; ordinary dates/counts use `tabular-nums` in the body face.

## 4. Geometry, Density, Shell Targets & Motion
- **Spacing:** `4px` base scale (`8, 12, 16, 20, 24, 32, 40px`); `16px` mobile / `28–36px` desktop gutters; `20–26px` section gap; `12–16px` row rhythm.
- **Radii:** `6–8px` controls, `8px` default panels, `8–12px` dialogs/sheets; `rounded-full` only for avatars or compact semantic badges.
- **Shell Dimension Targets (Phase 12.2.3):** Sidebar `228px` (`14.25rem`), top bar `60–64px` (`3.75rem`), max content `1280px` (`80rem`), secondary desktop rail `300px` (`18.75rem`).
- **Anti-Patterns:** No nested cards, no glass/glows, no decorative charts, no `transition: all`, no unapproved gradients on ordinary panels/cards.
- **Motion:** `120–180ms` opacity/color/transform transitions; `prefers-reduced-motion: reduce` preserves essential state feedback.
