# Phase 12.2.4 — Dashboard UI & Component Provenance

## 1. Student-First Home Hierarchy (`src/features/dashboard/components/dashboard-view.tsx`)

1. **Compact Header:** `Home / મુખ્ય પાનું` + 1-line summary + `Last checked` IST timestamp (removed `WelcomeBanner` and `EligibilityOverview` from Home).
2. **Primary Column (`lg:col-span-8`, first in DOM & mobile):**
   - **New Recruitments (`new-recruitments.tsx`):** Always first; up to 5 rows with authority, conditional `NEW` badge (`isNew`), ad number, `Published` / `Found on ExamAhead` date, `Last date` (`Not announced` when null), bookmark toggle (`aria-pressed`), `Details` link, and `Source` link.
   - **Latest Exam Updates (`latest-updates.tsx`):** Concise update list (up to 5).
3. **Secondary Rail (`lg:col-span-4`):**
   - **Closing Soon (`upcoming-deadlines-panel.tsx`):** Up to 3 open applications closing within 7 days (IST).
   - **Upcoming Exams:** Compact 3-item agenda with `/exams/calendar` link.
   - **Activity & Study:** Compact links to `/me/applications` and `/preparation` (no fake community upload).

## 2. Component Provenance

- Retained existing `@base-ui/react` + Deep Teal primitives (`Button`, `Badge`, `EmptyState`, `ErrorState`, `PageContainer`). No unverified external imports.
