# ExamAhead — Responsive & Accessibility Audit (`03-responsive-audit.md`)

**Tooling:** Playwright Chromium sweep against production `next start` (`http://localhost:3100`)  
**Viewports Tested (9):** `320px`, `360px`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`  
**Routes Swept (7):** `/dashboard` (redirects to `/login`), `/jobs`, `/jobs/gpssb-17-2025-26`, `/updates`, `/exams/calendar`, `/preparation`, `/login`  
**Console / Page Errors:** `0` console errors, `0` uncaught page errors.

---

## 1. Horizontal Overflow Matrix

| Viewport | `/jobs` | `/jobs/[slug]` | `/updates` | `/exams/calendar` | `/preparation` | `/login` |
|---|---|---|---|---|---|---|
| `320x640` | 0px | 0px | 0px | 0px | 0px | 0px |
| `360x740` | 0px | 0px | 0px | 0px | 0px | 0px |
| `390x844` | 0px | 0px | 0px | 0px | 0px | 0px |
| `430x932` | 0px | 0px | 0px | 0px | 0px | 0px |
| `768x1024` | 0px | 0px | 0px | 0px | 0px | 0px |
| `1024x768` | 0px | 0px | 0px | 0px | 0px | 0px |
| `1280x800` | 0px | 0px | 0px | 0px | 0px | 0px |
| `1440x900` | 0px | 0px | 0px | 0px | 0px | 0px |
| `1920x1080` | 0px | 0px | 0px | 0px | 0px | 0px |

**Result:** `0` horizontal overflows across all 63 viewport×route checks.

---

## 2. Touch Target & Mobile Layout Findings (`320px`–`430px`)

Automated DOM bounding-box audit found **28 touch-target warnings** (`< 24px` WCAG 2.5.8 minimum) across mobile viewports:

1. **`/updates` (`9` warnings on `320px`, `360px`, `390px`, `430px`):**
   - `Official PDF` inline links measure `100 x 16px` (`h = 16px < 24px`).
   - Hidden/visually-collapsed checkbox/filter inputs measure `1 x 1px`.
2. **`/login` (`1` warning per mobile viewport):**
   - `Browse public jobs without signing in ->` link measures `233 x 16px` (`h = 16px < 24px`).
3. **`/jobs` (`2` warnings per mobile viewport):**
   - Visually inspected in [jobs-390-mobile.png](file:///Users/dipesh/Downloads/MyProjects/examahead/docs/redesign/screenshots/jobs-390-mobile.png):
     - Search placeholder `"Search by job title, authority, advt. no., qua"` truncates mid-word.
     - Combined Search + Filters + Sort + List/Grid + Category Tabs occupy `~360px` vertically, pushing the first job card metadata below the fold on `390x844`.
     - `Upcoming` and `Closed` tabs are clipped outside the visible tab strip on `390px`.
     - Bottom navigation (`Home`, `Jobs`, `Updates`, `Exams`, `More`) has clean 5-item spacing and safe-area clearance.

---

## 3. Baseline Screenshots Captured

All screenshots saved under `docs/redesign/screenshots/` (unauthenticated public/login views, zero PII):
- `dashboard-1440-light.png` (unauthenticated redirect to `/login`)
- `dashboard-1440-dark.png` (`/login` dark mode)
- `dashboard-1440-gu.png` (`/login` with `examahead:locale=gu` — demonstrates missing `/login` translation)
- `dashboard-390-mobile.png` (`/login` mobile)
- `jobs-1440-light.png` (`/jobs` desktop)
- `jobs-390-mobile.png` (`/jobs` mobile)
- `calendar-1440-light.png` (`/exams/calendar` desktop)
- `login-1440-light.png` (`/login` desktop)
- `login-390-mobile.png` (`/login` mobile)
