# 04 — Data Integrity, Admin Verification & Eligibility Audit

## 1. Admin Verification Gate (`src/app/api/admin/data-health/route.ts`)
- Enforces `hasQualityFieldEvidence(fieldEvidenceJson, pdfPageEvidence, docCount)` transactionally inside `prisma.$transaction`:
  - Requires at least one field in `fieldEvidenceJson` with `status === "verified" | "corroborated"` (ignoring `_adminReview`) OR non-empty `pdfPageEvidence` paired with `docCount > 0`.
  - Requires `unresolvedIssues === 0` (including any `postExtractionConflict`).
  - Uses conditional `tx.recruitment.updateMany` with `expectedUpdatedAt` (`409 Conflict` on stale revision) and persists `_adminReview` audit metadata.

## 2. Eligibility Engine (`src/features/eligibility/engine.ts`)
- Deterministic criterion-by-criterion evaluation (`eligible`, `not_eligible`, `needs_verification`).
- Abstains (`needs_verification`) whenever `ageCutoffDateIso`, candidate DOB, category, domicile, mandatory qualification, or `mandatoryRulesVerified` is missing.
- Personal application stages (`src/config/applications.ts`) remain strictly labeled as manual personal tracking, never official outcomes.

## 3. Read-Only Production Data Audit Status
- **Status:** **BLOCKED locally** because Neon PostgreSQL (`ep-polished-feather-biepbb64-pooler.c-5.ap-southeast-1.aws.neon.tech:5432`) returned `P1001: Can't reach database server` during Phase 12 execution.
- **Required Owner Action (once Neon is reachable):** Run a read-only audit against production Neon to re-count legacy records, check for active non-recruitment notices, missing official URLs, or stale `VERIFIED` evidence before any cleanup.
