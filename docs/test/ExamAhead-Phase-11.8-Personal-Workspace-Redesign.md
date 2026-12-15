# ExamAhead — Phase 11.8: Professional Personal Workspace

Baseline commit: `da011b74e101461d6764b7270b85c11a17326482` (Phase 11.7 + retrospective 11.6.1).

## Objective

Redesign the entire authenticated personal workspace as a professional, task-first academic productivity tool. Improve real workflows, not just colors or spacing. Preserve the established Modern Academic Workbench / Forest & Brass design system, routing, security, Gujarati support and ₹0 monthly infrastructure constraint.

## 1. Mandatory design skill workflow

Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, `docs/redesign/design-skill-workflow.md`, `docs/redesign/11.6.1-retrospective-design-review.md` and `docs/redesign/12-exams-preparation.md` before editing. Locate the project-local installed SKILL.md files and load their relevant references. Keep pinned versions and verify Hairline checksums. Install missing skills only from the recorded official sources, project-locally; do not replace existing working skills or use paid generation.

- **Hallmark:** app-scope redesign, pre-flight, before/after captures, token discipline, preserved wiring and sloplint gates.
- **Astryx:** accessible component anatomy and interaction semantics; adapt to existing shadcn/Base UI, no Astryx runtime migration.
- **Hairline UI:** apply `fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells` as applicable, recording each check.
- **21st:** reference discovery for application trackers, settings forms, saved items and notifications. Record actual reference URLs or unavailable tooling; adapt patterns, not entire foreign design systems. No paid generation or public registry publishing.
- **Unslop:** audit and follow the prescribed nine-pass refinement order, checking spacing, color, icons, copy, typography, layout, detail, visuals and motion.
- **Impeccable:** Operate mode; shape, audit, adapt, harden, polish and accessible interaction. If the launcher remains blocked, report it and follow its documented manual fallback.
- **Stageshow:** read the workflow restriction; reserve it for Phase 11.12. Never simulate real workspace behavior in production.

Retain the permanent AGENTS.md rule for future UI work. Use one design system. Produce actual skill evidence, not just a table claiming that all skills passed.

## 2. Pre-flight and file-level scope

Inspect the current routes and actual rendered surfaces before editing. Record a Hallmark Picks/file plan, baseline UI problems and preserved handlers/routes. Do not delete or replace component trees without explicit file-level approval; preserve all existing URLs and functional contracts unless a documented fix is needed.

Routes:
- `/me/applications`
- `/me/saved`
- `/me/notifications`
- `/me/documents`
- `/me/profile`
- `/settings`

Primary files:
- `src/app/(workspace)/me/{applications,saved,notifications,documents,profile}/page.tsx`
- `src/app/(workspace)/settings/page.tsx`
- `src/features/workspace/components/{applications-view,saved-resources-view,notifications-view,documents-checklist-view,profile-view,settings-view}.tsx`
- `src/features/workspace/types.ts`
- `src/features/dashboard/context/{dashboard-context,applications-context,bookmarks-context,preparation-context,profile-notifications-context,ui-preferences-context,workspace-error-context}.tsx`
- `src/features/dashboard/context/workspace-api.ts`
- relevant `src/app/api/workspace/*`, `/api/profile`, DAL and repository files, only when a real workspace contract defect requires repair.
- `src/config/notifications.ts`, shared UI primitives and existing date utilities.

Keep changes focused on this phase. Authentication/admin UI redesign belongs to 11.9; global accessibility pass belongs to 11.10.

## 3. Workspace visual and interaction system

Use a consistent compact page heading, concise description, one primary action where useful, inline toolbars, hairline separators, restrained semantic status badges and predictable row actions. Use Geist Sans for operational headings and Noto Sans Gujarati for Gujarati text. Keep the shared theme tokens; no arbitrary colors or new parallel component library. No decorative KPI grids, fake stats, gradients, nested cards, excessive pills or unnecessary modal dialogs.

Desktop: readable full-width lists/tables with action alignment and a clear primary task. Tablet: structural reflow with no compressed unusable columns. Mobile: stacked rows, meaningful label/value pairs, concise actions and 44px hit areas; preserve all functions without hiding them behind clipped tables. Make all six pages feel like one coherent workspace.

Provide pending, loading, empty, partial-data, success, failure, disabled and retry states. A failed request must never look like a genuine empty workspace. Never present optimistic updates as persisted success before a server response.

## 4. Applications tracker — P0

- Preserve real application stages, notes, history, related recruitment/exam links, deletion and existing supported actions. Inspect actual enum and API before adding any new state or control.
- Recompose table and Kanban views: compact status/filter toolbar, meaningful counts, last updated, verified deadlines where available and a clear stage-change action. Kanban is optional on small screens; ensure an equivalent accessible list or stage selector, with no drag-only workflow.
- Resolve related jobs/exams by the authenticated user's saved application IDs rather than the first page of the public catalogue. No unrelated data or empty-string ID joins.
- Make query, authority, stage, sort, pagination and selected view consistent with URL state. Filter across the full user's scope before paginating. Use stable ordering and truthful totals.
- Validate stage transitions according to existing business rules. Test repeated clicks, concurrent changes, failures and rollback. Never lose notes when switching a stage.
- Make notes editing clear, preserve unsaved drafts on failure, show accurate save state, and offer a safe delete confirmation; cancel must not mutate anything.
- Application tracking is self-reported, not proof of submission to a government authority. Clearly separate tracking from official application submission; do not invent reference numbers or confirmation statuses.

## 5. Saved resources — P0

`/me/saved/page.tsx` currently loads broad public catalogues, then `SavedResourcesView` filters by the user's saved IDs. This can hide valid bookmarks beyond capped/default results and sends unnecessary records to the browser.

- Fetch resources scoped to the authenticated user's actual bookmarks/tracking relations on the server. Include all supported resource types: jobs, tracked exams, updates, syllabi and papers.
- Resolve canonical IDs, titles, slugs, source links and availability states from real records. Do not conflate exam IDs with recruitment IDs; no empty-ID tracking. Preserve existing bookmarks through changes.
- Implement consistent category tabs, per-category counts, search and pagination. Filter before slicing; no hidden caps or double pagination. Provide an honest state for a deleted/unavailable resource, with a safe remove action.
- Verify unsave, track/untrack and refresh persistence; update related counts after a successful mutation. Preserve ownership and prevent exposing another account's saved resources.
- No fake cards or demo content when a category is empty. Link to the real discovery page.

## 6. Notifications — P0

- Redesign as a readable inbox: unread/all views, category filters, localized dates, source/action links and clear read/unread state. Derive counts from the authenticated user's persisted records.
- Preserve mark-read, mark-unread, mark-all-read and current preference capabilities. Ensure bulk actions are user-scoped and provide pending/failure feedback.
- Move production metadata imports out of `mock-workspace.ts` into existing typed configuration where necessary, reusing `src/config/notifications.ts`. Avoid copying constants into parallel files.
- No fabricated alerts, unsupported delivery channels, or promises of push/email delivery that the backend does not support.
- Confirm source URL and related recruitment/update slug exist before presenting a link. Distinguish notifications from general public updates.

## 7. Documents checklist — P0

- Organize existing checklist entries by status/category, show completion only from persisted checklist data, and provide a simple status control and clear missing-item state.
- Explain that this is a personal preparation checklist, not official document verification. Requirements vary by recruitment.
- Do not implement document uploads, scans, identity storage or sensitive-file collection unless separately authorized. Do not label an item government-verified just because the user checks it off.
- Verify update persistence, retry/rollback, accessible controls, and correct empty versus loading states.

## 8. Profile — P0

- Design a clear form with sections for personal details, educational qualifications, experience, certifications, category/domicile, language and preferences supported by the real schema. No invented fields or misleading defaults.
- Use the existing onboarding/profile validation contracts. Preserve all stored values, optional unknowns, and existing IDs; avoid destructive replacement when editing one field. Check actual PATCH semantics and validation before changing form structure.
- Use proper labels, localized help, inline field errors, accessible date inputs, mobile-friendly selects, validation summaries and an explicit save action. Make a save result reflect actual API success, not merely clicking Save. Prevent double submit and preserve drafts after failures.
- Profile completeness must be derived from meaningful existing requirements, not a fabricated or misleading eligibility score. Explain that eligibility remains dependent on official evidence.
- Never expose DOB, category, name, emails or other personal details in logs, screenshots, URLs, public caches or client storage. Use isolated synthetic test profiles only for tests and clearly label them.

## 9. Settings — P0

- Organize account, appearance, language, supported notification preferences, privacy and relevant existing actions into clear sections.
- Remove or hide production-only-visible demo/reset controls (the current `settings-view.tsx` references `resetDemoData`). Do not provide a deceptive account deletion or data reset control if there is no fully implemented backend. Never delete existing user data without explicit user consent and a confirmed implementation.
- Verify theme and EN/GU preference persistence and actual notification preference save responses. Distinguish harmless local UI preferences from server-owned account data.
- Provide clear error feedback, accessible controls, and consistent saved/unsaved states. Maintain logout flow and session boundaries.

## 10. Backend, hydration and security contracts

- Retain `ProtectedGate`, authoritative DAL and API authorization, CSRF, rate limits, ownership checks and private caching protections; `proxy.ts` remains lightweight routing only.
- Inspect `workspace-api.ts` and focused providers. Distinguish initial hydration from empty, loading from failed, and guest from authenticated. Handle individual API failures and prevent late responses after account changes or logout. Avoid fetching all private workspace endpoints on public guest routes.
- Preserve server-side user isolation with userId taken from the verified session, never from arbitrary client input. Query saved and application relationships server-side; send only fields needed for the UI. No unnecessary public raw JSON endpoints or client-side encryption theater.
- Validate mutation payloads and responses. Inspect supported progress persistence: `recordRecentResource` in `preparation-context.tsx` currently only updates local state. If the UI promises cross-session recent resources, either implement reliable server persistence through the existing authorized progress contract (with a non-destructive migration if genuinely required), or label its session-only behavior accurately. Do not invent history.
- Use deterministic pagination, valid integers and bounded queries. Revalidate only the affected account's data after writes. Do not add paid services, broad refactors or destructive migrations.
- Preserve verified source data; no edits to official records purely for appearance.

## 11. Verification and authenticated test gate

This phase is incomplete without evidence of functioning private flows. Google OAuth remains an external owner gate. Never bypass production authentication. Use an isolated test DB and test-only authenticated fixtures or properly authorized test sessions via a test harness, with no test-login endpoints or credentials shipped to production. Clearly distinguish test fixture screenshots from real authenticated OAuth screenshots. Do not wait for owner sign-in to complete independent test work; report the remaining owner gate separately.

Test at 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920 and 640x360 landscape. Include EN/GU, light/dark, keyboard-only, reduced motion, 200% zoom, slow network and failed mutations. Inspect actual screenshots rather than relying on zero overflow alone.

Test with two isolated accounts: create/modify/delete application, notes and stages; save/unsave each supported type; track exams; read notifications; checklist progress; profile and settings save; refresh and logout/login persistence; unauthorized direct route/API access; cross-account access attempts; empty, error and pending states; expired sessions and cancellation. Assert counts, ownership and real DB state, including resources beyond first catalogue pages. Use known seed data only inside tests, no production mock data.

Run Hallmark `sloplint --scope app --render --kept` per actual installed CLI instructions. If render is unavailable, disclose exact failure and use Playwright captures; do not describe it as a full Hallmark render pass. Run Impeccable critique/detect where possible, Hairline checks and Unslop ordered refinement. Fix actual visual faults. Keep any justified waiver explicit. Validate accessibility via keyboard and automated checks; do not claim full WCAG compliance from automated scans.

Run `bun run arch:check`, `bunx prisma generate`, `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint`, `bun test`, `bun run build` and GitHub CI. Preserve existing tests and add meaningful workspace integration tests with an isolated DB. No skipped tests counted as verified integrations.

## 12. Deliverables and acceptance

Create `docs/redesign/13-personal-workspace.md` with file-level changes, before/after evidence, per-page five-skill evidence matrix (six pages × five requested skills), Impeccable and Stageshow status, actual commands and results, data contracts, security testing and outstanding limitations. Include concrete 21st reference URLs or blocker and recorded Unslop/Hairline passes, not generic checkmarks.

Save privacy-safe before/after captures under `docs/redesign/screenshots/phase-11.8/`: desktop/mobile for all six pages, representative tablet/dark/Gujarati, populated and empty states, failed-save state, application history/delete and relevant dialogs. If authenticated captures are unavailable, say exactly which surfaces were not visually verified. Never label login redirects as workspace screenshots.

Carry forward unrelated open findings into the final audit: repetitive official titles/derived descriptions in preparation and updates; dense mobile calendar toolbar; real OAuth two-account verification; verified syllabus data availability. Do not silently alter source records or mark these resolved without evidence.

Commit and push the scoped changes to main, following repository workflow. Report exact commit SHA, successful CI URL, counts, coverage, screenshot paths and unresolved gates. Do not self-award a perfect design or security score.

Next: Phase 11.9 — Authentication & Admin Redesign.
