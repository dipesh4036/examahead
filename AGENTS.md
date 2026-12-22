<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:examahead-design-workflow -->

## ExamAhead frontend design workflow

For every UI/UX task, read `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, and [docs/redesign/design-skill-workflow.md](docs/redesign/design-skill-workflow.md). Use **Superpowers** (`.agents/skills/using-superpowers/SKILL.md`, `obra/superpowers`, MIT) as the engineering workflow (`brainstorming`, `writing-plans`, `test-driven-development` RED→GREEN→REFACTOR, `systematic-debugging`, `requesting-code-review`, `verification-before-completion`), not as a replacement for design skills. Follow the mandatory 5-step UI sequence: (1) read product/design/architecture and screen contracts; (2) search and retrieve real free ReUI (`@reui` in `components.json`, `.agents/skills/reui/SKILL.md`) components or retain existing shadcn/Base UI primitives with provenance before choosing; (3) apply Hallmark app-scope direction (`sloplint.mjs`) and Astryx component anatomy/accessibility (without installing `@astryxdesign` runtime packages); (4) run Unslop's 9-pass review (CC BY 4.0) and Hairline UI's 7 hardening checks (`fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells`); (5) verify actual screen behavior, accessibility, EN/GU, light/dark, and rendered screenshots. For every frontend phase, run mandatory Playwright + `axe-core` verification across all 7 viewports (`260px`, `320px`, `390px`, `768px`, `1024px`, `1440px`, `2560px`) checking zero horizontal page overflow, zero unintended text clipping, zero overlapping components, zero console errors, proper Gujarati and English rendering, responsive typography and spacing, accessible touch targets, keyboard navigation, WCAG AA contrast, appropriate max-width containers at `2560px`, and no unnecessary content hiding at `260px`, and capture screenshots for all 7 viewports. Keep existing Impeccable (UX/a11y QA) and Stageshow (product previews/walkthroughs only) rules intact; 21st.dev is retired as a required source (historical/optional only). Never claim a skill was applied if it was not loaded or its checks were not performed. When a skill or CLI is unavailable, report the blocker and manually verify the relevant quality criteria.

<!-- END:examahead-design-workflow -->

<!-- BEGIN:reui-agent-rules -->
## ReUI design rules (every UI edit, follow-ups included)

This project uses an existing design system: ReUI on shadcn/ui. Keep its look. Generic frontend advice (vary fonts or themes, gradients, page-load or staggered reveals, "2-3 intentional motions", Framer Motion) does not apply here, and other design skills lose where they disagree.

1. Use installed components first (`components/ui`, `components/reui`): tables `data-grid`, filtering `filters`, boards `kanban`, modals `Dialog` or `AlertDialog`, toasts `sonner`. Never set height, radius, padding, shadow or motion on them; use `size`, `variant`, `spacing`.
2. Color: semantic tokens. State: `<Badge variant="success-light">` from `@/components/reui/badge` at default size, or Alert variants. Raw palette only for categorical identity, with its `dark:` pair.
3. Spacing: `gap-*` on the parent: `gap-1` to `gap-2` in a row, `gap-3` to `gap-4` between groups, `gap-6` to `gap-8` between sections. Type: `text-sm` body, `text-xs` meta, nothing smaller; never resize FrameTitle or CardTitle.
4. Motion: installed parts already animate; never retime them. Yours: hover `transition-colors`; reveal `duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]`; transform and opacity only; never `transition-all`, bounce, or a stagger on table rows or lists of 20+; at most 1 entrance per view; `MotionConfig reducedMotion="user"` plus `motion-reduce:`.
5. Every data region: empty state with an action, `Skeleton` loading, inline error with Retry.
6. Before UI code, write the plan from `.agents/skills/reui/SKILL.md` in your reply. Before you finish, run its self-check on the files you changed and fix every hit (2 rounds at most). Full rules: `.agents/skills/reui/SKILL.md`. If that folder is missing, call the `reui` MCP tool `get_agent_skill`.

Managed by the ReUI installer. Edits between the markers are replaced on the next run.
<!-- END:reui-agent-rules -->

<!-- BEGIN:parallel-subagent-workflow -->
## Parallel Subagent Execution

For multi-surface phases with independent modules (pages, repositories, tests, documentation):
- Main agent coordinates shared contracts, prevents file conflicts, and performs final integration, build, and browser verification.
- Independent subagents may be invoked in parallel with disjoint file ownership:
  - Agent 1: Research and architecture.
  - Agent 2+: Dedicated feature pages/components with strict non-overlapping file paths.
  - Final Agent: Security, compliance, and regression testing.
<!-- END:parallel-subagent-workflow -->
