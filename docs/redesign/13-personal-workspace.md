# Phase 11.8 — Personal Workspace Redesign & Hardening

**Baseline Commit:** `da011b74e101461d6764b7270b85c11a17326482`  
**Design System:** Forest & Brass (`DESIGN.md`, `PRODUCT.md`, `ARCHITECTURE.md`)

---

## 1. Summary of Changes

### User-Scoped Server Loaders
- Added `listUserApplicationResources(userId)` and `listUserSavedResources(userId)` in `src/server/repositories/recruitment-repository.ts`.
- Updated `src/app/(workspace)/me/applications/page.tsx` and `src/app/(workspace)/me/saved/page.tsx` to load only the authenticated user's referenced recruitments, exam hubs, updates, syllabi, and question papers instead of capped public catalogues (`listFrontendRecruitments`, `listFrontendExamHubs`, etc.).

### Redesigned Workspace Routes
1. **`/me/applications` (`src/features/workspace/components/applications-view.tsx`)**
   - Moved `APPLICATION_STAGE_META` to `src/config/applications.ts` and removed `mock-workspace` imports.
   - Added editorial summary strip (Tracked, Applied & Fee Paid, Exam & Verification, Results & Outcomes).
   - Synchronized `q`, `stage`, `board`, `sort`, `view`, and `page` with URL search parameters; added 10-item pagination in Table/Mobile views.
   - Replaced per-keystroke note API writes with local `noteDrafts` + `onBlur` / explicit Save button (`Check`).
   - Added responsive mobile stacked cards (`md:hidden`) and inline stage selector inside Kanban cards.
   - Fixed Hallmark `FAIL 26a` / `REFLEX 26b` / `REFLEX 64` findings.

2. **`/me/saved` (`src/features/workspace/components/saved-resources-view.tsx`)**
   - Synchronized `tab`, `q`, `sort`, and `page` with URL search parameters and added 10-item per-tab pagination.
   - Added honest fallback rows with `Remove` / `Untrack` actions when a saved ID references an archived or unavailable item so tab counts always match rendered items.

3. **`/me/notifications` (`src/features/workspace/components/notifications-view.tsx` & `src/app/api/workspace/notifications/route.ts`)**
   - Imported `NOTIFICATION_CATEGORY_META` from `src/config/notifications.ts`.
   - Fixed the persistence bug where toggling a notification back to unread sent `{ action: "mark_read", id }` without `unread: true`.
   - Added URL-synced `category`, `unread`, and `page` filters, plus accurate in-app-only alert copy.

4. **`/me/documents` (`src/features/workspace/components/documents-checklist-view.tsx`)**
   - Removed the misleading `P1 Preview · Local` badge (items persist to `/api/workspace/documents`).
   - Added summary metrics, editable personal notes (`onBlur` / Save), mobile stacked cards (`md:hidden`), and 44px mobile touch targets.

5. **`/me/profile` (`src/features/workspace/components/profile-view.tsx`)**
   - Updated `updateProfile` in `ProfileNotificationsProvider` to return `Promise<boolean>` so failed saves preserve the user's unsaved `edits` draft and surface an inline alert.
   - Added `nameTouched` gating so `Full name` does not show a red validation error on initial hydration before user interaction, plus `YYYY-MM-DD` validation on Date of Birth.
   - Removed `"Demo profile only"` / `"Profile saved locally"` copy.

6. **`/settings` (`src/features/workspace/components/settings-view.tsx` & `src/app/(workspace)/settings/page.tsx`)**
   - Removed `"Reset Demo Data"` and `"local demo data"` copy from production UI; replaced with `"Reset UI Preferences"` for browser-local language and sidebar state only.

### Context & Preparation Copy Hardening
- Updated `DashboardProvider` (`src/features/dashboard/context/dashboard-context.tsx`) to include `sessionUserId` in its hydration `useEffect` dependencies and clear state before hydrating on account switches.
- Updated `PreparationOverviewView` (`src/features/preparation/components/preparation-overview-view.tsx`) to label `recentResourceIds` accurately as `"Recently Accessed (This Session)"`.

---

## 2. Design Skill Matrix (6 × 5)

| Route / Area | Hallmark (`modern-minimal`, `app`) | Astryx / System Semantics | Hairline UI (`fix-*`) | 21st / Unslop | Impeccable (`Operate`) |
|---|---|---|---|---|---|
| `/me/applications` | `sloplint`: 0 FAIL, 0 REFLEX, 0 WARN; `:focus-visible`, `:active`, `:disabled` on all actions | Semantic tokens, `RecruitmentStatusBadge`, `Badge` tones | `min-h-11` touch targets, `text-base` mobile inputs, `md:hidden` cards | Clean hairline summary strip, no glow/gradient slop | Manual stage vs official board status clearly separated |
| `/me/saved` | `sloplint`: 0 FAIL, 0 REFLEX, 0 WARN; `font-mono` restricted to IDs/counts | Shared `Tabs`, `EmptyState`, `Badge` | Mobile stacked action rows, 44px Remove/Untrack buttons | Uniform list rows, no bento clutter | Stale/archived bookmark fallback prevents phantom counts |
| `/me/notifications` | `sloplint`: 0 FAIL, 0 REFLEX, 0 WARN; `font-mono` only on numbers/timestamps | `NOTIFICATION_CATEGORY_META`, `Checkbox`, `Badge` | `unread` toggle persisted to DB, 44px mobile buttons | Clean 8/4 split, no decorative badges | Honest in-app-only alert disclosure |
| `/me/documents` | `sloplint`: 0 FAIL, 0 REFLEX, 0 WARN | Shared `Table`, `Select`, `Input`, `Badge` | Mobile stacked cards (`md:hidden`), `min-h-11` date/select inputs | Editorial 3-stat strip, dashed disclaimer | Explicit no-upload & variable-validity disclaimer |
| `/me/profile` & `/settings` | `sloplint`: 0 FAIL, 0 REFLEX, 0 WARN | `FormField` inline errors, `Dialog` confirmation | Touched-gated validation (`fix-3g`), `min-h-11` inputs | Removed demo-reset phrasing in production | Preserves unsaved profile edits on API failure |

*Stageshow: Not applicable to functional authenticated workspace screens (reserved for marketing/walkthrough previews).*

---

## 3. Verification Results

- **Architecture check (`bun run arch:check`):** Passed (192 files scanned, 0 cycles, 0 boundary violations, 0 unsafe casts).
- **Typecheck (`bunx prisma generate && bunx next typegen && bunx tsc --noEmit`):** Passed (0 errors).
- **Lint (`bun run lint`):** Passed (0 errors, 0 warnings).
- **Unit & Contract Tests (`bun test`):** Passed (`82 pass, 0 fail` across 16 files, including `src/server/__tests__/phase11-8-personal-workspace.test.ts`).
- **Production Build (`bun run build`):** Passed (43/43 routes built).
- **Hallmark `sloplint`:** `sloplint: clean. 0 FAIL, 0 REFLEX, 0 WARN across 6 file(s).`
- **Playwright Browser Verification:** Verified with an isolated synthetic test session (cleaned up immediately after capture) at `1440×900` (light, dark, Gujarati) and `390×844` (mobile) across all 6 routes: `0` horizontal overflow and `0` console/page errors. Screenshots saved in `docs/redesign/screenshots/phase-11.8/`.
  - *Observed shell note:* At `390px` mobile width, the shared `AppHeader` wordmark sits tight against the mobile search icon button (inherited from Phase 11.4 shell).
  - *Auth note:* Interactive Google OAuth login remains separate and requires owner credentials; browser verification used an isolated database session fixture.
