# 14 — Job Details (`/jobs/[slug]`)

## Purpose
Displays a structured, source-cited recruitment breakdown for each Gujarat government notification without implying ExamAhead submits applications.

## Files
- `src/app/(dashboard)/jobs/[slug]/page.tsx` — Statically generated dynamic route (`generateStaticParams` + `generateMetadata`) with `notFound()` handling.
- `src/features/jobs/components/job-details-view.tsx` — Header with breadcrumbs, status/trust badges, save & share actions, quick overview strip, section jump navigation, and 9 detailed sections (`Overview`, `Eligibility Breakdown`, `Category-wise Vacancies`, `Important Dates`, `Salary & Fees`, `Selection Process`, `Preparation`, `Official Documents & Checklist`, `Recruitment Timeline`).
- `src/features/jobs/components/sticky-apply-summary.tsx` — Desktop sticky right-side application summary and mobile sticky bottom action bar with `Apply on Official Portal` external link, `Save Job`, and `Mark Applied` persisted in `DashboardContext`.
- `src/features/jobs/types.ts` & `src/features/jobs/data/mock-jobs.ts` — Typed recruitment contracts preserving `null` for unannounced fields and storing `sourceUrl`, `pdfPageEvidence`, and `verificationStatus`.
