# Phase 12.2.2 — Component Provenance (ReUI & shadcn/Base UI)

**Primary Collection:** ReUI (`https://reui.io/`, `https://github.com/keenthemes/reui`, MIT open-source).  
**Registry Config (`components.json`):** `"@reui": "https://reui.io/r/{style}/{name}.json"` (`style: "base-nova"`).  
**ReUI Agent Skill:** `.agents/skills/reui/SKILL.md` (v`68f0e6fa91`, project-local).

| Component / Primitive | Provenance / URL | License & Flavor | Dependencies | Phase 12.2.2 Status | Notes |
|---|---|---|---|---|---|
| `Button` (`src/components/ui/button.tsx`) | Existing `shadcn` Base UI (`@base-ui/react/button`) | MIT, Base UI | `@base-ui/react`, `class-variance-authority`, `lucide-react` | **Adapted** | Added `brand` gradient CTA variant (`--brand-gradient`) while keeping `default` solid `--primary`, `loading` spinner, `active:scale-[0.98]`, `disabled` states |
| `Badge` (`src/components/ui/badge.tsx`) | Existing `shadcn` + Deep Teal semantic tokens | MIT | `class-variance-authority` | **Adapted** | Added `teal` variant and mapped `@deprecated` `brass` alias to Deep Teal `--accent` / `--accent-foreground` |
| `@reui/frame` | `https://reui.io/r/base-nova/frame.json` (verified HTTP 200) | MIT (`keenthemes/reui`), Base UI | `class-variance-authority`, `cn` | **Verified / Deferred to 12.2.4** | Clean panel/list container for Home & Jobs |
| `@reui/badge` | `https://reui.io/r/base-nova/badge.json` (verified HTTP 200) | MIT (`keenthemes/reui`), Base UI | `@base-ui/react`, `cva`, `cn` | **Verified / Deferred to 12.2.4** | Evaluated against existing `badge.tsx`; current `badge.tsx` sufficient for 12.2.2 |
| `@reui/alert` | `https://reui.io/r/base-nova/alert.json` (verified HTTP 200) | MIT (`keenthemes/reui`), Base UI | `cva`, `cn` | **Verified / Deferred to 12.2.4** | Available for inline error/stale banners |
| `@reui/filters`, `@reui/data-grid` | `https://reui.io/r/base-nova/{filters,data-grid}.json` (verified HTTP 200) | MIT (`keenthemes/reui`), Base UI | `@tanstack/react-table` (data-grid), `date-fns` (filters) | **Verified / Deferred to 12.2.5/12.2.8** | Heavy table/filter dependencies deferred to `/jobs` & `/admin` |
| `Input`, `Select`, `Checkbox`, `Tabs`, `Dialog`, `Sheet`, `Popover`, `Skeleton`, `Table`, `Tooltip` | `src/components/ui/*.tsx` | MIT, `@base-ui/react` | `@base-ui/react` | **Retained** | Automatically inherit Deep Teal CSS variables from `globals.css` |
