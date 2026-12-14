# ExamAhead — Three Visual Directions (`04-visual-directions.md`)

**Design Context:** ExamAhead operates in **Operate** mode (task-oriented discovery, eligibility verification, deadline tracking, and preparation). Every direction preserves Forest & Brass brand equity or refines it for higher clarity, scannability, and WCAG AA contrast in both English and Gujarati.

---

## Direction 1: Modern Academic Workbench *(Recommended)*

A crisp, high-craft refinement of the incumbent Forest & Brass palette—shifting from card-heavy cream boxes to hairline-separated architectural tables, restrained elevation, and focused typography.

- **Light Palette:** Canvas `#F7F5EE`, Surface `#FCFBF7`, Secondary/Sidebar `#EFECE2`, Ink `#1B2620`, Muted Ink `#4A5850`, Primary `#233B2E`, Brass Accent `#B59B62`, Accessible Brass Text `#6D5829`, Border `#D8DDD1`, Success `#1D5435`/`#E7F2EB`, Warning `#785212`/`#FBF4DF`, Danger `#991B1B`/`#FCEBEC`.
- **Dark Palette:** Canvas `#0F1612`, Surface `#16201B`, Secondary/Sidebar `#121B16`, Ink `#ECEAE0`, Muted Ink `#A3B0A6`, Primary `#C8B07A`, Brass Accent `#B59B62`, Border `#27362E`.
- **Typography:** `Geist Sans` for all UI headings, controls, and tables; `Instrument Serif` reserved strictly for welcome/empty-state moments and future marketing; `Noto Sans Gujarati` (`1.7` line-height); `Geist Mono` (`tabular-nums`) for ad numbers, dates, fees, and vacancies.
- **Layout & Components:** Hairline row lists instead of nested card grids; 1px borders (`#D8DDD1`); 6px control radius; compact 1-row filter toolbar on `/jobs` and mobile; conditional metadata chips (never 5x `"Not published"` placeholders).
- **Pros:** Preserves existing Forest & Brass identity while eliminating card bloat and visual noise; fastest to implement incrementally without token churn.
- **Cons:** Less dramatic visual departure if a stark white/neutral enterprise look is desired.
- **Suitability:** **Best fit (9.5/10)** — aligns directly with Gujarat academic productivity, Gujarati readability, and Operate-mode scannability.

---

## Direction 2: Minimal Enterprise

A Linear/Vercel-inspired neutral slate productivity interface with a single deep-forest brand accent and zero warm paper tinting.

- **Light Palette:** Canvas `#FAFAFA`, Surface `#FFFFFF`, Sidebar `#F4F4F5`, Ink `#11181C`, Muted Ink `#525B60`, Primary `#1E3A2F`, Accent `#0F766E`, Border `#E4E4E7`, Success `#15803D`/`#F0FDF4`, Warning `#B45309`/`#FFFBEB`, Danger `#B91C1C`/`#FEF2F2`.
- **Dark Palette:** Canvas `#090B0A`, Surface `#111413`, Sidebar `#0D100F`, Ink `#F4F4F5`, Muted Ink `#9CA3AF`, Primary `#6EE7B7`, Border `#27272A`.
- **Typography:** `Geist Sans` everywhere (`600` headings, `-0.02em` tracking); `Noto Sans Gujarati`; `Geist Mono` (`tabular-nums`). No serif face.
- **Layout & Components:** Full-width dense data tables, compact 32–36px controls, sticky table headers, subtle hover row highlights (`#F4F4F5`), zero decorative motifs.
- **Pros:** Maximum information density and instant familiarity for power users; zero distraction.
- **Cons:** Risks feeling cold/generic and discards the distinctive Forest & Brass heritage identity established in `DESIGN.md`.
- **Suitability:** **Good (8.0/10)** — strong usability, weaker brand memorability.

---

## Direction 3: Premium Editorial Productivity

A high-contrast, publication-grade journal aesthetic pairing generous whitespace, crisp black/ivory contrast, and brass hairline rules.

- **Light Palette:** Canvas `#FBF9F4`, Surface `#FFFFFF`, Sidebar `#F3EFE4`, Ink `#141915`, Muted Ink `#555E57`, Primary `#1C3026`, Brass `#9E8247`, Border `#DDD8CA`.
- **Dark Palette:** Canvas `#121412`, Surface `#1A1D1A`, Sidebar `#151815`, Ink `#F2EFE6`, Muted Ink `#A8A59B`, Primary `#D4BA82`, Border `#2E322C`.
- **Typography:** `Instrument Serif` for H1/H2 page & section titles (`32px`/`24px`); `Geist Sans` for body/controls; `Noto Sans Gujarati`; `Geist Mono` for metadata.
- **Layout & Components:** Generous `32px` section spacing, editorial 2-column reading layouts on `/jobs/[slug]` and `/updates/[slug]`, hairline dividers instead of card boxes.
- **Pros:** High aesthetic authority and unmistakable craftsmanship on detail pages.
- **Cons:** Lower above-the-fold density on `/jobs`, `/exams/calendar`, and `/me/applications`; `Instrument Serif` can clash with dense Gujarati/English tabular lists.
- **Suitability:** **Moderate (7.5/10)** — great for `/updates/[slug]` and future marketing, too airy for dense job/application tracking.
