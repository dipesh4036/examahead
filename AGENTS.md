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

For every UI/UX task, read `PRODUCT.md`, `DESIGN.md`, and [docs/redesign/design-skill-workflow.md](docs/redesign/design-skill-workflow.md). Use Hallmark for art direction and visual craft; Astryx for component semantics, design-system patterns, and consistency (without installing `@astryxdesign` runtime packages); 21st for reference/component discovery; Unslop for anti-AI-slop critique and ordered refinement; Hairline UI (`fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells`) for device, interaction, theme, and performance hardening; and Impeccable for product UX, accessibility, and visual QA. Use Stageshow for product previews and walkthroughs only. Follow the recorded sequence, keep one design system, inspect actual rendered screenshots, and report real tool outputs. Never claim a skill was applied if it was not loaded or its checks were not performed. When a skill or CLI is unavailable, report the blocker and manually verify the relevant quality criteria.

<!-- END:examahead-design-workflow -->
