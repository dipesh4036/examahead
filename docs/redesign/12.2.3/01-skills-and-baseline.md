# Phase 12.2.3 — Skills & Predecessor Baseline

**Predecessor Gate:** Local Phase 12.2.1 and 12.2.2 reports (`docs/redesign/12.2.1/*`, `docs/redesign/12.2.2/*`) and Deep Teal tokens (`src/config/design-tokens.ts`, `src/app/globals.css`, `DESIGN.md`) are present locally; remote `origin/main` remains at `9bdf3d2e068d1ecc6d3b1eccbc49e529cbbdad4b` (Phase 12.1) pending separate commit/push.

---

## 1. Superpowers Installation & Activation

- **Source:** `https://github.com/obra/superpowers` (MIT)
- **CLI Check:** `agy` binary not present in shell; installed project-locally via `npx skills add obra/superpowers --skill ... -a antigravity -y` into `.agents/skills/` and recorded in `skills-lock.json`.
- **Installed Skills (12):** `using-superpowers`, `brainstorming`, `writing-plans`, `using-git-worktrees`, `test-driven-development`, `systematic-debugging`, `executing-plans`, `subagent-driven-development`, `requesting-code-review`, `receiving-code-review`, `verification-before-completion`, `finishing-a-development-branch`.
- **Workflow Docs Updated:** `AGENTS.md` and `docs/redesign/design-skill-workflow.md` updated to record Superpowers as the engineering workflow (not a replacement for design skills) and ReUI as the sole primary external component collection.

## 2. Six-Family Skill Matrix

1. **Superpowers:** Applied (`using-superpowers`, `test-driven-development` RED→GREEN→REFACTOR, `verification-before-completion`).
2. **ReUI:** `.agents/skills/reui/SKILL.md` (`v68f0e6fa91`), `@reui` registry in `components.json`.
3. **Hallmark:** `sloplint.mjs --scope component --json` run on shell components.
4. **Astryx:** Reference-only anatomy & `aria-current="page"` / `aria-expanded` / `aria-label` checks.
5. **Hairline UI (7 checks):** Mobile `min-h-14` (`>= 44px`), `pb-[env(safe-area-inset-bottom)]`, `min-w-0`, `text-xs` Gujarati readability, `transition-colors`, `motion-reduce:`.
6. **Unslop (CC BY 4.0):** Quiet sidebar (`--shell-sidebar-width: 228px`), no collapsible submenus, no gradients on nav items, clean Deep Teal `bg-selected` tint.
