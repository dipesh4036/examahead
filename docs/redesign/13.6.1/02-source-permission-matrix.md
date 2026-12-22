# Phase 13.6.1 — Government Source Permission Matrix

Reviewed on: **2026-12-21** (implemented in `src/server/compliance/source-registry.ts`)

| Source | Official Domain | Policy / Robots Evidence | Automated Access | Reproduction | PDF Processing | Commercial Use | Hyperlinking |
|---|---|---|---|---|---|---|---|
| **GPSC** | `gpsc.gujarat.gov.in` | `https://gpsc.gujarat.gov.in/Policies` explicitly prohibits copying, downloading, republishing, or commercial distribution without prior permission; permits direct hyperlinking with notice to `ps2sec-gpsc-ahd@gujarat.gov.in`. `/robots.txt` returned 404. | `PERMISSION_REQUIRED` | `RESTRICTED` | `RESTRICTED` | `RESTRICTED` | `ALLOWED` |
| **OJAS** | `ojas.gujarat.gov.in` | No machine-readable reuse license verified; `/robots.txt` returned 404. | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` |
| **GPSC OJAS** | `gpsc-ojas.gujarat.gov.in` | Governed by GPSC policies; `/robots.txt` returned HTML fallback. | `PERMISSION_REQUIRED` | `RESTRICTED` | `RESTRICTED` | `RESTRICTED` | `ALLOWED` |
| **GSSSB** | `gsssb.gujarat.gov.in` | No explicit automated access permission; `/robots.txt` returned HTML. | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` |
| **GPSSB** | `gpssb.gujarat.gov.in` | No explicit automated access permission; `/robots.txt` returned HTML. | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` |
| **GHC** | `hc-ojas.gujarat.gov.in` | `/robots.txt` returned 404; portal terms unverified. | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` |
| **GPRB** | `lrdgujarat2021.in` | TLS certificate expired (`CERTIFICATE_VERIFY_FAILED`). Never bypass TLS. | `RESTRICTED` | `UNVERIFIED` | `RESTRICTED` | `RESTRICTED` | `UNVERIFIED` |
| **SEB** | `sebexam.org` | TLS chain verification failed (`unable to get local issuer certificate`). | `RESTRICTED` | `UNVERIFIED` | `RESTRICTED` | `RESTRICTED` | `UNVERIFIED` |
| **GSRTC** | `gsrtc.in` | `/robots.txt` returned HTML meta redirect; no API/reuse terms verified. | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` |
| **MUNICIPAL** | `ahmedabadcity.gov.in` | TLS handshake failed (`UNSAFE_LEGACY_RENEGOTIATION_DISABLED`). | `RESTRICTED` | `UNVERIFIED` | `RESTRICTED` | `RESTRICTED` | `UNVERIFIED` |

## Enforcement
- `runIngestionBatch()` (`src/server/ingestion/pipeline.ts`) checks `isAutomatedIngestionAllowed(adapter.code)` and `SOURCE_INGESTION_ENABLED === "true"` before running any adapter.
- Restricted/unverified sources are skipped cleanly without network calls.
- PDF downloads and Gemini extraction are fail-closed via `isPdfProcessingAllowed()` and `getProductionFeatureControls()`.
