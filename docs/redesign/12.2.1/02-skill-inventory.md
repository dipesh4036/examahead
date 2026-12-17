# Phase 12.2.1 — Project-Local Skill Inventory

All five mandatory skill families are present locally under `.agents/skills/` with non-empty `SKILL.md` files and no broken symlinks.

| Family / Module | Status | Source | Canonical Path | Recorded Commit / SHA-256 | License | Antigravity Discovery | CLI / Tooling Status |
|---|---|---|---|---|---|---|---|
| **Hallmark** | **Verified / Reused** | `Nutlope/hallmark` | `.agents/skills/hallmark/SKILL.md` | `04977e15f3dfd6ee4b74c887dac3eb52665d6c92` / `25a1ff92...da53dc3` | Upstream repo license | Yes | `node .agents/skills/hallmark/scripts/sloplint.mjs` works (`0 FAIL / 2 REFLEX`) |
| **Astryx** | **Verified / Reused** | `meta/astryx` | `.agents/skills/astryx/SKILL.md` | `983fec7c908aaf12a34b1d24b27ef4942bdfeb17` / `5376cf9d...fe61818` | Upstream repo license | Yes | `astryx` CLI not installed globally (`astryx not found`); used as anatomy/a11y reference only (no `@astryxdesign` runtime packages) |
| **21st** | **Verified (CLI Auth Blocked)** | `21st-dev/skill` | `.agents/skills/21st/SKILL.md` | `b4a32b12f7ed89c510b64e2eb67ada97ce0d2b83` / `cc5a8f24...85e3ec4` | Upstream repo license | Yes | `npx -y @21st-dev/cli` runs, but `find` / `/r/<user>/<slug>` require `21st login` or `TWENTYFIRST_TOKEN` |
| **Unslop** | **Verified / Reused** | `heydamir/unslop` | `.agents/skills/unslop/SKILL.md` | `896748a3220f50b16070b065941d9abba9e9b4f3` / `722481fe...f43962d` | **CC BY 4.0** (`@heydamir`) | Yes | Markdown 9-pass review workflow |
| **Hairline: `fix-mobile`** | **Verified / Reused** | `hairlineui.com/skills` | `.agents/skills/fix-mobile/SKILL.md` | `34974e0d...0ba74d` | Hairline UI skill | Yes | Checklist & CSS/layout rules |
| **Hairline: `fix-dark-leaks`** | **Verified / Reused** | `hairlineui.com/skills` | `.agents/skills/fix-dark-leaks/SKILL.md` | `e545657e...e9d05c` | Hairline UI skill | Yes | Checklist & theme token rules |
| **Hairline: `fix-scroll`** | **Verified / Reused** | `hairlineui.com/skills` | `.agents/skills/fix-scroll/SKILL.md` | `165e6552...41da81` | Hairline UI skill | Yes | Checklist & scroll/overlay rules |
| **Hairline: `fix-buttons`** | **Verified / Reused** | `hairlineui.com/skills` | `.agents/skills/fix-buttons/SKILL.md` | `51285674...0f0683d` | Hairline UI skill | Yes | Checklist & Tailwind v4 button rules |
| **Hairline: `fix-ui-lag`** | **Verified / Reused** | `hairlineui.com/skills` | `.agents/skills/fix-ui-lag/SKILL.md` | `16d2bb7b...303ac9` | Hairline UI skill | Yes | Checklist & animation/rAF rules |
| **Hairline: `fix-3g`** | **Verified / Reused** | `hairlineui.com/skills` | `.agents/skills/fix-3g/SKILL.md` | `01f80874...444a07d` | Hairline UI skill | Yes | Checklist & CLS/loading rules |
| **Hairline: `fix-ai-tells`** | **Verified / Reused** | `hairlineui.com/skills` | `.agents/skills/fix-ai-tells/SKILL.md` | `4fa0c2e9...44eb0` | Hairline UI skill | Yes | Checklist & anti-slop rules |
| **Impeccable** | **Preserved** | `pbakaus/impeccable` | `.agents/skills/impeccable/SKILL.md` | `9196bd73e0dd7c6b949ace432922ed1fbc1236e8` | Preserved | Yes | Product UX & accessibility QA |
| **Stageshow** | **Preserved** | `benjitaylor/skills` | `.agents/skills/stageshow/SKILL.md` | `299140fafd08df55a9c234e610c3f64af3f45531` | Preserved | Yes | Product previews & walkthroughs only |
