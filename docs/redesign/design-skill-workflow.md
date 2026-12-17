# ExamAhead Design Skill Workflow

**Active Production Theme (Phase 12.2.2+):** Deep Teal (`DESIGN.md`, `src/app/globals.css`, `src/config/design-tokens.ts`).
**Primary External Component Collection:** **ReUI** (`https://reui.io/`, `@reui` in `components.json`, MIT open-source, `base-nova` Base UI flavor). `21st.dev` is retired as a required source (kept as historical/optional asset only; no 21st login/token required).
**Engineering Workflow:** **Superpowers** (`https://github.com/obra/superpowers`, MIT, `.agents/skills/using-superpowers/SKILL.md`): `brainstorming`, `writing-plans`, `test-driven-development` (RED→GREEN→REFACTOR), `systematic-debugging`, `requesting-code-review`, `verification-before-completion`.

---

## 1. Mandatory Five Skill Families & Provenance

| Family | Source | Canonical Project-Local Path | Recorded Revision / Checksum | License / Notes |
|---|---|---|---|---|
| **21st.dev** | `https://github.com/21st-dev/skill` | `.agents/skills/21st/SKILL.md` | `b4a32b12f7ed89c510b64e2eb67ada97ce0d2b83` (`sha256: cc5a8f248ca297c3caa6c795c9fe97499348219f7959f924137e9d77d85e3ec4`) | Discovery via `npx -y @21st-dev/cli find` (requires `21st login` / `TWENTYFIRST_TOKEN` for code retrieval). |
| **Hallmark** | `https://github.com/Nutlope/hallmark` | `.agents/skills/hallmark/SKILL.md` | `04977e15f3dfd6ee4b74c887dac3eb52665d6c92` (`sha256: 25a1ff92d925b2389e8409f42fb8ad7e033fceca8b5d1f07ed4ca4c28da53dc3`) | App-scope direction + `node .agents/skills/hallmark/scripts/sloplint.mjs <target> --scope app --json`. |
| **Astryx** | `https://github.com/meta/astryx` | `.agents/skills/astryx/SKILL.md` | `983fec7c908aaf12a34b1d24b27ef4942bdfeb17` (`sha256: 5376cf9d0db6ef35f058348d2fa2fd30305be9e42c4585ba61de1f668fe61818`) | Component semantics & accessibility reference only. Never install `@astryxdesign` runtime packages. |
| **Unslop** | `https://github.com/heydamir/unslop` | `.agents/skills/unslop/SKILL.md` | `896748a3220f50b16070b065941d9abba9e9b4f3` (`sha256: 722481fe9782dcfb28f66620a208a105c53c22560d6fc609cdde5dee3f43962d`) | **CC BY 4.0** (Damir Sokolovsky / `@heydamir`) — preserve attribution. Nine-pass ordered review. |
| **Hairline UI** | `https://hairlineui.com/skills` | `.agents/skills/fix-*/SKILL.md` | 7 modules verified (see below) | Device, dark-mode, scroll, button, UI lag, 3G, and AI-tell hardening. |

### Hairline UI Seven Mandatory Modules
1. `fix-mobile` (`.agents/skills/fix-mobile/SKILL.md`, `sha256: 34974e0d9b2d97baaf5975f05302c909747ec555ff384c441694a2d92d0ba74d`)
2. `fix-dark-leaks` (`.agents/skills/fix-dark-leaks/SKILL.md`, `sha256: e545657ea16c78cfc9841f777ae6f322b0943f828965d24fc8e8fc5e0de9d05c`)
3. `fix-scroll` (`.agents/skills/fix-scroll/SKILL.md`, `sha256: 165e65520b7827ad64b49360aefe9e337be63bfab57213d77b792fb66c41da81`)
4. `fix-buttons` (`.agents/skills/fix-buttons/SKILL.md`, `sha256: 51285674b066422e0e049d26223a47b9f03d73dd987cfa6e9cf2348c30f0683d`)
5. `fix-ui-lag` (`.agents/skills/fix-ui-lag/SKILL.md`, `sha256: 16d2bb7b3609d0b6aa46eaf47cbc93d79721de8114a3ad5d97e0842ba2303ac9`)
6. `fix-3g` (`.agents/skills/fix-3g/SKILL.md`, `sha256: 01f80874e02c79d5afcb2fb92430474373d09028c3585de50286a1dfd444a07d`)
7. `fix-ai-tells` (`.agents/skills/fix-ai-tells/SKILL.md`, `sha256: 4fa0c2e9137e1450bb612f8813d336238e8573e0e5b0357f7d6ccaddf44eb0`)

Preserved companion skills: `impeccable` (product UX/accessibility QA) and `stageshow` (isolated product previews and walkthroughs only).

---

## 2. Mandatory Five-Step Execution Order (Phase 12.2.x)

1. **Read contracts:** Read `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, and actual screen/repository contracts before proposing or editing UI.
2. **Search & retrieve 21st.dev components:** Use `npx -y @21st-dev/cli find` / `get` for free/public components and record URL, author/slug, license, and dependencies before choosing. If unauthenticated or blocked, record `BLOCKED` rather than substituting invented components.
3. **Hallmark + Astryx direction & anatomy:** Apply Hallmark app-scope direction (`sloplint.mjs`) and Astryx component anatomy/accessibility semantics without installing `@astryxdesign` runtime packages.
4. **Unslop + Hairline ordered review:** Run Unslop's 9-pass review (spacing, color, icons, copy, type, layout, details, visuals, motion) and Hairline's 7 checks (`fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells`) where relevant.
5. **Verify actual screen behavior:** Check keyboard/focus, EN/GU wrapping, light/dark parity, mobile 320px/390px, desktop 1440px, `bun run arch:check`, `bunx tsc --noEmit`, `bun run lint`, `bun test`, `bun run build`, and rendered screenshots. Report real tool outputs only.
