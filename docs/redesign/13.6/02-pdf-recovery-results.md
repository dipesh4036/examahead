# Phase 13.6 — Real PDF Recovery Results (Isolated PostgreSQL Clone)

Executed `runIdempotentRecruitmentRecovery({ fetchPdfs: true, pdfLimit: 40 })` twice against an isolated PostgreSQL 18 clone of the `77` production records (production DB kept strictly read-only):

## PDF Extraction Stats (`38` attempted)
- Downloaded: `36 / 38` (`94.7%`)
- Extracted Unicode text (`unpdf`): `26 / 38` (`68.4%`)
- Scanned / image-only / empty text layer (`tesseract` & `pdftoppm` not installed on host): `10 / 38` (`26.3%`)
- Failed (`>12 MB` max size limit on `sebexam.org` question papers): `2 / 38` (`5.3%`)

## Before vs. After Field Coverage (`77` records)
| Field | Before | After |
| --- | --- | --- |
| `vacanciesTotal` | `1` | `4` |
| `educationSummary` | `1` | `8` |
| `ageLimits` | `0` | `1` |
| `salary` | `0` | `1` |
| `appStart` / `appClose` / `feeDate` / `examDate` | `2 / 15 / 1 / 3` | `2 / 15 / 1 / 3` |

- `recoveredCount` on Run 1: `9` real records enriched with `fieldEvidenceJson.recovery` preserved.
- `recoveredCount` on Run 2: `0` (proving idempotency; `VERIFIED` records untouched).
