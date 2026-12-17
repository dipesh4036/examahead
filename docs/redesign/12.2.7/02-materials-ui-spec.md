# Phase 12.2.7 — Materials UI Specification

- **Design System:** ExamAhead Deep Teal (`DESIGN.md`, `src/app/globals.css`, `src/config/design-tokens.ts`).
- **Component Collection:** ReUI (`@reui` in `components.json`, `base-nova`): `Frame`/`FramePanel` (`@/components/reui/frame`), `Badge` (`@/components/reui/badge`), `Alert`/`AlertTitle`/`AlertDescription` (`@/components/reui/alert`), plus retained Base UI / shadcn primitives (`Button`, `Input`, `Select`, `Dialog`, `Sheet`, `Checkbox`, `Skeleton`). No second UI library or new animation dependency added.
- **Skills Applied:**
  - **Superpowers:** Spec review -> TDD RED (`phase12-2-7-materials-ui-security.test.ts`) -> GREEN -> REFACTOR -> Verification before completion.
  - **ReUI:** Plan-first Frame-led operational/flow layout, semantic tokens, `gap-*` spacing, `Skeleton` loading, `EmptyState` + `ErrorState` with Retry.
  - **Hallmark (`sloplint.mjs`):** `0 FAIL, 0 REFLEX` across all 7 materials components (`gate 10a` `transition-transform` on progress bar, `gate 26b` `active:`/`disabled:`, `gate 27` `motion-safe:animate-spin`).
  - **Astryx & Hairline UI:** Accessible file input `aria-label`, `>= 16px` mobile inputs, `min-h-10`/`44px` mobile touch targets, `320px`/`390px`/`768px`/`1440px` zero horizontal overflow, dark mode parity, `motion-reduce:` support.
  - **Unslop (CC BY 4.0):** Restrained Deep Teal academic surfaces, no fake ratings/download counts, no gradients/glows.

## Routes & IA
- `/preparation/materials` (`src/app/(workspace)/preparation/materials/page.tsx`) — Student library (`MaterialsLibrary`)
- `/preparation/materials/upload` (`src/app/(workspace)/preparation/materials/upload/page.tsx`) — 3-step upload flow (`MaterialUploadForm`)
- `/preparation/materials/mine` (`src/app/(workspace)/preparation/materials/mine/page.tsx`) — Owner uploads & delete queue (`MyMaterialsView`)
- `/admin/materials` (`src/app/(admin)/admin/materials/page.tsx`) — Admin moderation queue (`AdminMaterialsModerationView`)
- Navigation wired in `src/config/navigation.ts` (`Study Materials` under Explore for onboarded users; `Materials Moderation` under Admin for admins) and contextual links in `PreparationOverviewView` and `ExamHubView`.
