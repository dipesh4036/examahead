# ExamAhead Frontend Design Workflow

Every UI/UX task, new route, redesign, responsive fix, or visual review in ExamAhead MUST follow this workflow and consult all installed design skill sets while preserving one shared design system (`DESIGN.md`, `PRODUCT.md`, `ARCHITECTURE.md`).

---

## 1. Installed Skill Inventory & Provenance

### Project-Local Skills (`skills-lock.json`)
| Skill | Source | Commit | Installation Path | Primary Role |
|---|---|---|---|---|
| **Hallmark** | `Nutlope/hallmark` | `04977e15f3dfd6ee4b74c887dac3eb52665d6c92` | `.agents/skills/hallmark/SKILL.md` | Art direction, visual craft, token discipline, app-scope `sloplint` & `--kept` wiring review |
| **Astryx** | `meta/astryx` | `983fec7c908aaf12a34b1d24b27ef4942bdfeb17` | `.agents/skills/astryx/SKILL.md` | Component semantics, prop conventions, accessible interaction patterns (reference-only; no `@astryxdesign` runtime install) |
| **21st** | `21st-dev/skill` | `b4a32b12f7ed89c510b64e2eb67ada97ce0d2b83` | `.agents/skills/21st/SKILL.md` | Reference/pattern discovery (`find`, `check`); adapted to ExamAhead tokens without hosted AI generation or publish commands |
| **Unslop** | `heydamir/unslop` (CC BY 4.0, Damir Sokolovsky) | `896748a3220f50b16070b065941d9abba9e9b4f3` | `.agents/skills/unslop/SKILL.md` | Anti-AI-slop audit & 9-pass refinement (spacing, color, icons, copy, type, layout, details, visuals, motion) |
| **Impeccable** | `pbakaus/impeccable` | `9196bd73e0dd7c6b949ace432922ed1fbc1236e8` | `.agents/skills/impeccable/SKILL.md` | Product UX & accessibility (`Operate` mode for work screens, `Read` mode for detail pages) |
| **Stageshow** | `benjitaylor/skills` | `299140fafd08df55a9c234e610c3f64af3f45531` | `.agents/skills/stageshow/SKILL.md` | Product walkthroughs & showcases only (Phase 11.12); never replaces functional app screens |

### Hairline UI Repair Skills (`.agents/skills/fix-*`)
Downloaded from official raw Markdown endpoints (`https://hairlineui.com/skills/<slug>.md`, MIT License):

| Skill | Official URL | SHA-256 | Focus |
|---|---|---|---|
| `fix-mobile` | `https://hairlineui.com/skills/fix-mobile.md` | `34974e0d9b2d97baaf5975f05302c909747ec555ff384c441694a2d92d0ba74d` | 320–390px overflow, >=16px mobile inputs, `100dvh`/safe-area, 44px tap targets |
| `fix-dark-leaks` | `https://hairlineui.com/skills/fix-dark-leaks.md` | `e545657ea16c78cfc9841f777ae6f322b0943f828965d24fc8e8fc5e0de9d05c` | `color-scheme: dark`, FOUC, unpaired light colors, contrast |
| `fix-scroll` | `https://hairlineui.com/skills/fix-scroll.md` | `165e65520b7827ad64b49360aefe9e337be63bfab57213d77b792fb66c41da81` | `overflow: clip`, `position: sticky`, `scrollbar-gutter: stable`, `overscroll-contain` |
| `fix-buttons` | `https://hairlineui.com/skills/fix-buttons.md` | `51285674b066422e0e049d26223a47b9f03d73dd987cfa6e9cf2348c30f0683d` | `cursor-pointer`, Tailwind v4 `active:scale` transition, `focus-visible`, double-submit |
| `fix-ui-lag` | `https://hairlineui.com/skills/fix-ui-lag.md` | `16d2bb7b3609d0b6aa46eaf47cbc93d79721de8114a3ad5d97e0842ba2303ac9` | 4x CPU throttle smoothness, no `transition-all`, no layout-property transitions |
| `fix-3g` | `https://hairlineui.com/skills/fix-3g.md` | `01f80874e02c79d5afcb2fb92430474373d09028c3585de50286a1dfd444a07d` | Pending vs empty states, unsized media CLS, hydration dead-zones |
| `fix-ai-tells` | `https://hairlineui.com/skills/fix-ai-tells.md` | `4fa0c2e913737e1450bb612f8813d336238e8573e0e5b0357f7d6ccaddf44eb0` | 25 objective AI tells (buzzwords, fake stats, em-dash spam, glows, gradient H1) |

---

## 2. Precedence & Conflict Resolution

1. **User requirements, factual correctness, security, and functioning routes** take highest priority. Never weaken auth, CSRF, DAL, or data honesty to satisfy a visual rule.
2. **`PRODUCT.md` and `DESIGN.md` (Modern Academic Workbench — Forest & Brass)** define the locked palette, typography (`Geist Sans`, `Noto Sans Gujarati`, `Geist Mono`), spacing, and radii.
3. **Complementary skill guidance:**
   - **Astryx:** Consult component anatomy, accessible states, and prop consistency only; keep ExamAhead's Tailwind v4 + shadcn/Base UI stack without installing `@astryxdesign/*`.
   - **21st:** Use `find` / `check` for reference patterns when needed; never use paid hosted AI generation (`21st-ai`) or public registry sync (`21st-design-sync`, `21st-registry`).
   - **Unslop:** Follow its 9-pass refinement order within the agreed Modern Academic Workbench direction.
   - **Stageshow:** Reserved exclusively for product showcase/walkthrough surfaces (Phase 11.12).

---

## 3. Mandatory Execution Order

1. **Baseline:** Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, and prior `docs/redesign/` files. Inspect the live app and capture before screenshots across desktop, tablet, mobile, light/dark, and Gujarati.
2. **Direction:** Apply Hallmark (`--scope app`), Impeccable (`Operate` / `Read`), and Unslop (`Audit` + `Direction`) while preserving Forest & Brass brand assets.
3. **Patterns:** Consult Astryx component semantics and 21st references where needed, adapting to existing `src/components/ui/` and `src/components/shared/` primitives.
4. **Build:** Fix data/query contracts before composing UI. Apply Hallmark, Impeccable, and Unslop's ordered refinement passes.
5. **Harden:** Apply Hairline UI checks (`fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells`).
6. **Verify:** Run Hallmark `sloplint --scope app --render --kept`, Playwright multi-viewport checks (`320`–`1920`px), `bun run arch:check`, `tsc --noEmit`, `lint`, `bun test`, and `bun run build`. Record exact commands, outputs, waivers, and blockers in `docs/redesign/`.
