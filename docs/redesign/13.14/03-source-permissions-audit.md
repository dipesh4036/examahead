# Source Permissions Audit (`src/server/compliance/source-registry.ts`)

**Audit Date:** 2026-12-22
**Registry Last Reviewed Date:** 2026-12-21
**Source of Truth:** [`src/server/compliance/source-registry.ts`](file:///Users/dipesh/Downloads/MyProjects/examahead/src/server/compliance/source-registry.ts)
**Feature Controls:** [`src/lib/feature-controls.ts`](file:///Users/dipesh/Downloads/MyProjects/examahead/src/lib/feature-controls.ts)

---

## Executive Summary

- **Fail-Closed Compliance Posture:** Under `isSourceAllowedForPublicPublication()` and `isSourceContentReproductionAllowed()` in [`src/server/compliance/source-registry.ts`](file:///Users/dipesh/Downloads/MyProjects/examahead/src/server/compliance/source-registry.ts), public publication requires `reproductionPermission === "ALLOWED"` (unless `RESTRICTED_SOURCE_PUBLICATION_ENABLED === "true"`). Sources marked `UNVERIFIED`, `RESTRICTED`, `PERMISSION_REQUIRED`, as well as unknown/unregistered authorities (such as test authorities), are blocked by default.
- **Publishable Record Count:** **0 of 81** current Neon DB recruitment records are publicly publishable until written or otherwise verified permission is established for at least one source (`reproductionPermission === "ALLOWED"`).
- **Assumptions & Scraping Policy:** **No permission is assumed** for any portal, and **no live external scraping was run** during this audit. All permission statuses and restriction notes reflect the verified registry entries in `GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY`.

---

## Complete 10-Source Permission Matrix

| `sourceCode` | Source Name | Official Domain | Policy URL | `automatedAccessPermission` | `reproductionPermission` | `pdfProcessingPermission` | `commercialUsagePermission` | `hyperlinkingPermission` | Neon DB Records (of 81) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `GPSC` | Gujarat Public Service Commission | `gpsc.gujarat.gov.in` | `https://gpsc.gujarat.gov.in/Policies` | `PERMISSION_REQUIRED` | `RESTRICTED` | `RESTRICTED` | `RESTRICTED` | `ALLOWED` | 15 |
| `OJAS` | OJAS Gujarat | `ojas.gujarat.gov.in` | `https://ojas.gujarat.gov.in/` | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` | 4 |
| `GPSC_OJAS` | GPSC OJAS Portal | `gpsc-ojas.gujarat.gov.in` | `https://gpsc.gujarat.gov.in/Policies` | `PERMISSION_REQUIRED` | `RESTRICTED` | `RESTRICTED` | `RESTRICTED` | `ALLOWED` | 4 |
| `GSSSB` | Gujarat Subordinate Service Selection Board | `gsssb.gujarat.gov.in` | `https://gsssb.gujarat.gov.in/` | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` | 19 |
| `GPSSB` | Gujarat Panchayat Service Selection Board | `gpssb.gujarat.gov.in` | `https://gpssb.gujarat.gov.in/` | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` | 9 |
| `GHC` | High Court of Gujarat | `hc-ojas.gujarat.gov.in` | `https://hc-ojas.gujarat.gov.in/` | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` | 9 |
| `GPRB` | Gujarat Police Recruitment Board | `lrdgujarat2021.in` | `https://lrdgujarat2021.in/` | `RESTRICTED` | `UNVERIFIED` | `RESTRICTED` | `RESTRICTED` | `UNVERIFIED` | 4 |
| `SEB` | State Examination Board | `sebexam.org` | `https://sebexam.org/` | `RESTRICTED` | `UNVERIFIED` | `RESTRICTED` | `RESTRICTED` | `UNVERIFIED` | 13 |
| `GSRTC` | Gujarat State Road Transport Corporation | `gsrtc.in` | `https://gsrtc.in/` | `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` | `RESTRICTED` | `UNVERIFIED` | 0 |
| `MUNICIPAL` | Gujarat Municipal Corporations | `ahmedabadcity.gov.in` | `https://ahmedabadcity.gov.in/` | `RESTRICTED` | `UNVERIFIED` | `RESTRICTED` | `RESTRICTED` | `UNVERIFIED` | 0 |

> **Additional Neon DB Records:** `4` records belong to test authorities (unregistered/unknown in `GOVERNMENT_SOURCE_COMPLIANCE_REGISTRY`), bringing the total to **81** recruitment records (`19 + 15 + 13 + 9 + 9 + 4 + 4 + 4 + 4 + 0 + 0 = 81`). Unknown sources return `null` from `getSourceComplianceEntry()` and are blocked under fail-closed compliance.

---

## Exact Evidence & Restrictions (from `source-registry.ts`)

1. **`GPSC` — Gujarat Public Service Commission** (`gpsc.gujarat.gov.in`, reviewed `2026-12-21`)
   - **Evidence & Restrictions:** GPSC Policies explicitly prohibit copying, modifying, downloading, publishing, republishing, or commercial distribution without prior explicit permission. Direct hyperlinking is permitted with notice to `ps2sec-gpsc-ahd@gujarat.gov.in`. `/robots.txt` returned HTTP 404.

2. **`OJAS` — OJAS Gujarat** (`ojas.gujarat.gov.in`, reviewed `2026-12-21`)
   - **Evidence & Restrictions:** No explicit machine-readable reuse license or public API terms verified on `ojas.gujarat.gov.in`; `/robots.txt` returned HTTP 404. Automated scraping and PDF redistribution remain disabled until written permission is confirmed.

3. **`GPSC_OJAS` — GPSC OJAS Portal** (`gpsc-ojas.gujarat.gov.in`, reviewed `2026-12-21`)
   - **Evidence & Restrictions:** Governed by GPSC policies prohibiting reproduction, downloading, and redistribution without prior written permission. `/robots.txt` served an HTML fallback page.

4. **`GSSSB` — Gujarat Subordinate Service Selection Board** (`gsssb.gujarat.gov.in`, reviewed `2026-12-21`)
   - **Evidence & Restrictions:** No explicit public API or automated scraping permission found; `/robots.txt` served an HTML page. Disabled pending policy/permission verification.

5. **`GPSSB` — Gujarat Panchayat Service Selection Board** (`gpssb.gujarat.gov.in`, reviewed `2026-12-21`)
   - **Evidence & Restrictions:** No explicit automated access or PDF reproduction permission verified; `/robots.txt` returned HTML fallback. Disabled pending verification.

6. **`GHC` — High Court of Gujarat** (`hc-ojas.gujarat.gov.in`, reviewed `2026-12-21`)
   - **Evidence & Restrictions:** HC-OJAS portal; `/robots.txt` returned HTTP 404. Judicial/recruitment portal terms require explicit verification before automated ingestion.

7. **`GPRB` — Gujarat Police Recruitment Board** (`lrdgujarat2021.in`, reviewed `2026-12-21`)
   - **Evidence & Restrictions:** TLS certificate verification failed (expired certificate on `lrdgujarat2021.in` as of `2026-12-21`). Never bypass TLS errors; automated access disabled.

8. **`SEB` — State Examination Board** (`sebexam.org`, reviewed `2026-12-21`)
   - **Evidence & Restrictions:** TLS chain verification failed (unable to get local issuer certificate on `sebexam.org` as of `2026-12-21`). Never bypass TLS errors; automated access disabled.

9. **`GSRTC` — Gujarat State Road Transport Corporation** (`gsrtc.in`, reviewed `2026-12-21`)
   - **Evidence & Restrictions:** `/robots.txt` returned an HTML meta-redirect page; no explicit automated access or redistribution permission verified.

10. **`MUNICIPAL` — Gujarat Municipal Corporations** (`ahmedabadcity.gov.in`, reviewed `2026-12-21`)
    - **Evidence & Restrictions:** TLS handshake failed with `UNSAFE_LEGACY_RENEGOTIATION_DISABLED` on `ahmedabadcity.gov.in`. Never weaken TLS security settings; automated access disabled.

---

## Fail-Closed Compliance Gates

In [`src/server/compliance/source-registry.ts`](file:///Users/dipesh/Downloads/MyProjects/examahead/src/server/compliance/source-registry.ts) and [`src/lib/feature-controls.ts`](file:///Users/dipesh/Downloads/MyProjects/examahead/src/lib/feature-controls.ts):

- **Public Publication (`isSourceAllowedForPublicPublication` / `isSourceContentReproductionAllowed`):** Requires `reproductionPermission === "ALLOWED"` (unless `RESTRICTED_SOURCE_PUBLICATION_ENABLED === "true"`). Because 2 sources are `RESTRICTED` (`GPSC`, `GPSC_OJAS`), 8 sources are `UNVERIFIED` (`OJAS`, `GSSSB`, `GPSSB`, `GHC`, `GPRB`, `SEB`, `GSRTC`, `MUNICIPAL`), and 4 test-authority records are unknown/unregistered, **0 of 81** recruitment records are publicly publishable.
- **Automated Ingestion (`isAutomatedIngestionAllowed`):** Requires `SOURCE_INGESTION_ENABLED === "true"` and `automatedAccessPermission === "ALLOWED"`. Currently **0 of 10** sources qualify.
- **PDF Processing (`isPdfProcessingAllowed`):** Requires `SOURCE_INGESTION_ENABLED === "true"`, `PDF_DOWNLOAD_ENABLED === "true"`, and `pdfProcessingPermission === "ALLOWED"`. Currently **0 of 10** sources qualify.
- **Gemini Processing (`isGeminiProcessingAllowedForSource`):** Requires `SOURCE_INGESTION_ENABLED === "true"`, `PDF_DOWNLOAD_ENABLED === "true"`, `GEMINI_PROCESSING_ENABLED === "true"`, `pdfProcessingPermission === "ALLOWED"`, and `reproductionPermission === "ALLOWED"`. Currently **0 of 10** sources qualify.
- **Hyperlinking (`isSourceHyperlinkAllowed`):** Only `GPSC` and `GPSC_OJAS` have `hyperlinkingPermission === "ALLOWED"` (subject to notice to `ps2sec-gpsc-ahd@gujarat.gov.in` per GPSC Policies). The remaining 8 sources are `UNVERIFIED`.
