# ExamAhead — Design System (`DESIGN.md`)

## Identity & Positioning
- **Brand:** ExamAhead
- **Tagline:** Know what's next. Prepare better.
- **Audience:** Gujarat government exam aspirants (English & Gujarati).
- **Personality:** Academic, focused, sophisticated, approachable, trustworthy.
- **Independence:** Independent platform — never use government seals, official emblems, or imply official affiliation.
- **Brand Assets:** `public/brand/` (`favicon.svg`, `logo-light.svg`, `logo-dark.svg`, `logo-mono-dark.svg`, `logo-mono-light.svg`) and `src/components/brand/` (`ExamAheadLogo`, `StepwellArchMotif`).

## Color System — Forest & Brass
Single source of truth: `src/config/design-tokens.ts` and `src/app/globals.css`.

| Token | Light | Dark | Role |
|---|---|---|---|
| `background` | `#F5F3E8` | `#111814` | Primary canvas (Ivory / Deep Forest) |
| `card` / `popover` | `#FBF9F1` | `#18221D` | Elevated surfaces |
| `foreground` | `#202B23` | `#ECEAE0` | Primary ink |
| `primary` | `#263C30` | `#C8B07A` | Primary actions & active indicators |
| `primary-foreground` | `#F5F3E8` | `#151E19` | Text on primary |
| `brass` | `#B59B62` | `#B59B62` | Architectural highlights (used sparingly) |
| `brass-text` | `#6D5829` | `#D7C394` | Accessible brass text/links |
| `muted` | `#D4D9CC` | `#26352D` | Muted surfaces & borders |
| `muted-foreground` | `#455348` | `#A7B2A8` | Secondary copy |
| `success` / `fg` | `#E7F2EB` / `#1D5435` | `#173123` / `#8CE0AE` | Eligible / Open / Verified |
| `warning` / `fg` | `#FBF4DF` / `#785212` | `#332914` / `#F2C97D` | Needs review / Closing soon / Revised |
| `danger` / `fg` | `#FCEBEC` / `#991B1B` | `#391B1E` / `#F5A3A3` | Not eligible / Cancelled / Sync error |

## Typography
Configured in `src/lib/fonts.ts` via `next/font/google`:
- **Instrument Serif** (`--font-serif`): Editorial display & page headings.
- **Geist Sans** (`--font-sans`): Dashboard UI, controls, body copy.
- **Noto Sans Gujarati** (`--font-gujarati`): Gujarati content with `1.72` line height.
- **Geist Mono** (`--font-mono`): Advertisement numbers, IST timestamps, vacancies, salary (`tabular-nums`).

## Layout & Craft Rules
- **Base unit:** 4px; max content width `1280px`; 12-column responsive grid.
- **App Shell:** `240px` collapsible desktop sidebar (`64px` collapsed), `64px` sticky header, mobile bottom navigation (`Home`, `Jobs`, `Updates`, `Exams`, `More` drawer).
- **Surface Discipline:** 1px hairline borders (`border`, `border-subtle`, dashed/dotted architectural dividers), restrained radii (`4px`–`12px`), no nested cards, no purple/blue gradients, no eyebrow kickers above headings.
- **Motion:** Lightweight CSS transitions (`150–200ms`) in app UI; GSAP (`300–500ms`) reserved for showcase/marketing reveals, always honoring `prefers-reduced-motion`.
