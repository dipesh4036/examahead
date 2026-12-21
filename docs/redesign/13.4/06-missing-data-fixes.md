# Phase 13.4 — Missing Data Fixes

- Updated `getFrontendRecruitmentBySlug` in `src/server/repositories/recruitment-repository.ts` to include `exams: { include: { stages: true, syllabi: true } }`.
- Updated `mapDbRecruitmentToFrontend` to map `selectionStages`, `examPattern`, and `syllabusTopics` from `row.exams` and support `fee_last_date`, `exam_date`, and `result_date` date kinds.
- Updated `RecruitmentDetailPanel` to display contextual fallbacks (`Not announced`, `Not specified in notification`, `Check official notification`) and never render `0`, `null`, `undefined`, or `NaN` for missing numeric data.
- Upstream PDF/scraper extraction (`salary`, `fees`, `ageLimits`, `vacancyCategory`) remains a separate backend parser phase and is documented honestly without fabrication.
