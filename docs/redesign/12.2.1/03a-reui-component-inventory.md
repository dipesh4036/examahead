# Phase 12.2.1a — ReUI Component Inventory (Supersedes 21st.dev Provisional Inventory)

**Owner Decision (2026-12-17):** Replace 21st.dev with **ReUI** (`https://reui.io/`, `https://github.com/keenthemes/reui`, MIT open-source) as the sole primary external component collection, paired with existing `shadcn/ui` (`@base-ui/react`, style `base-nova`) primitives. `03-21st-component-inventory.md` is preserved as historical Phase 12.2.1 evidence; no 21st login/token or runtime dependency is required.

**Registry Configuration:** `"@reui": "https://reui.io/r/{style}/{name}.json"` added to `components.json` (resolves `style = "base-nova"`).  
**ReUI Agent Skill:** Installed project-locally at `.agents/skills/reui/SKILL.md` (version `68f0e6fa91`).

---

## 16-Slot Foundation & Redesign Component Matrix

| # | Slot | ReUI / shadcn Source | URL / Provenance | License & Flavor | Dependencies | Current File | Action & Phase |
|---|---|---|---|---|---|---|---|
| 1 | **Design system / compact button** | `shadcn` `button` (existing) | `src/components/ui/button.tsx` | MIT (`@base-ui/react`) | `@base-ui/react`, `cva` | `src/components/ui/button.tsx` | **Retain & adapt tokens** (12.2.2) |
| 2 | **Sidebar** | Existing `app-sidebar` + `shadcn` primitives | `src/components/layout/app-sidebar.tsx` | Project-local (`@base-ui/react`) | `lucide-react` | `src/components/layout/app-sidebar.tsx` | **Defer** to **12.2.3** |
| 3 | **Header** | Existing `app-header` | `src/components/layout/app-header.tsx` | Project-local | `lucide-react` | `src/components/layout/app-header.tsx` | **Defer** to **12.2.3** |
| 4 | **Mobile navigation** | Existing `mobile-navigation` | `src/components/layout/mobile-navigation.tsx` | Project-local | `lucide-react` | `src/components/layout/mobile-navigation.tsx` | **Defer** to **12.2.3** |
| 5 | **Search** | Existing `input` + `dialog` | `src/components/ui/input.tsx`, `dialog.tsx` | MIT (`@base-ui/react`) | `@base-ui/react` | `src/components/ui/input.tsx` | **Defer** to **12.2.3 / 12.2.5** |
| 6 | **Account menu** | Existing `popover` / `dropdown-menu` | `src/components/ui/popover.tsx` | MIT (`@base-ui/react`) | `@base-ui/react` | `src/components/ui/popover.tsx` | **Defer** to **12.2.3** |
| 7 | **Recruitment feed** | ReUI `frame` (`@reui/frame`) + list rows | `https://reui.io/r/base-nova/frame.json` | MIT (keenthemes/reui), Base UI | `cva`, `cn` | `src/features/dashboard/components/recommended-jobs.tsx` | **Defer** to **12.2.4** |
| 8 | **Status indicator** | ReUI `badge` (`@reui/badge`) | `https://reui.io/r/base-nova/badge.json` | MIT (keenthemes/reui), Base UI | `@base-ui/react`, `cva`, `cn` | `src/components/ui/badge.tsx`, `src/components/shared/status-badges.tsx` | **Retain existing `badge.tsx` + adapt Deep Teal tokens** (12.2.2); evaluate `@reui/badge` variants in 12.2.4 |
| 9 | **Deadline list** | ReUI `frame` + compact rows | `https://reui.io/r/base-nova/frame.json` | MIT, Base UI | `cva`, `cn` | `src/features/dashboard/components/upcoming-deadlines-panel.tsx` | **Defer** to **12.2.4** |
| 10 | **Exam update row** | ReUI `frame` + compact rows | `https://reui.io/r/base-nova/frame.json` | MIT, Base UI | `cva`, `cn` | `src/features/dashboard/components/latest-updates.tsx` | **Defer** to **12.2.4** |
| 11 | **Empty / loading / error** | ReUI `alert` (`@reui/alert`) + existing `state-panels` / `skeleton` | `https://reui.io/r/base-nova/alert.json` | MIT (keenthemes/reui), Base UI | `cva`, `cn` | `src/components/shared/state-panels.tsx`, `src/components/ui/skeleton.tsx` | **Retain & adapt tokens** (12.2.2); `@reui/alert` available if needed |
| 12 | **Filter drawer** | Existing `sheet` / `dialog` + ReUI `filters` (optional) | `https://reui.io/r/base-nova/filters.json` | MIT, Base UI | `cva`, `cn`, `date-fns` | `src/components/ui/sheet.tsx` | **Defer** to **12.2.5** |
| 13 | **Calendar** | Existing `exam-calendar` + `calendar-preview` | `src/features/dashboard/components/exam-calendar.tsx` | Project-local | `lucide-react` | `src/features/dashboard/components/exam-calendar.tsx` | **Defer** to **12.2.5** |
| 14 | **Materials list** | ReUI `frame` / `document-link` | `https://reui.io/r/base-nova/frame.json` | MIT, Base UI | `cva`, `cn` | `src/components/shared/document-link.tsx` | **Defer** to **12.2.7** |
| 15 | **Upload form** | Existing `input` / `checkbox` + ReUI form patterns | `https://reui.io/docs/registry` | MIT, Base UI | — | New slot (post-preflight approval) | **Defer** to **12.2.7** |
| 16 | **Report / moderation** | Existing `dialog` + `select` + ReUI `alert` | `https://reui.io/r/base-nova/alert.json` | MIT, Base UI | `cva`, `cn` | `src/components/ui/dialog.tsx`, `select.tsx` | **Defer** to **12.2.7 / 12.2.8** |

**Phase 12.2.2 Decision:** Existing `src/components/ui/*` primitives (`button`, `badge`, `input`, `select`, `checkbox`, `tabs`, `dialog`, `sheet`, `popover`, `skeleton`, `table`, `tooltip`) already use `@base-ui/react` (`base-nova`) and inherit CSS custom properties cleanly. No external ReUI component import is required in Phase 12.2.2; `@reui` registry is configured and verified for Phase 12.2.3–12.2.8.
