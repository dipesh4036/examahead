# Phase 13.6.1 — Owner Actions Required (By Priority)

## P0 — Mandatory Before Public Launch
1. **Publish Real Grievance Officer & Entity Details:** Update `src/app/(public)/contact/page.tsx` and `src/app/(public)/privacy-policy/page.tsx` with the real Data Fiduciary name, India-based Grievance Officer name, functional grievance email, and physical correspondence address.
2. **Professional Legal Review:** Have Indian legal counsel review Privacy Policy, Terms & Conditions, Copyright Policy, and DPDP Act, 2023 / DPDP Rules, 2025 readiness.
3. **Notify GPSC for Hyperlinking / Permission:** Send hyperlinking notice to `ps2sec-gpsc-ahd@gujarat.gov.in` per `https://gpsc.gujarat.gov.in/Policies`, and request written permission before ever enabling automated GPSC ingestion or PDF processing.

## P1 — Before Enabling Automated Ingestion or AI
4. **Obtain Written Source Permissions / Verify Policies:** Review and record explicit written permissions for OJAS, GSSSB, GPSSB, GHC, GSRTC, and Municipal portals before setting `SOURCE_INGESTION_ENABLED=true`.
5. **Upgrade Gemini to Paid Billing Tier (if used):** Link a Google Cloud billing account so prompts/text are not used for model training or human review.

## P2 — Before Enabling Community Materials or Monetization
6. **Deploy Malware Scanner & Legal Safe-Harbor Workflow:** Operationalize ClamAV (`CLAMD_HOST`), Backblaze B2 private bucket, and copyright moderation before enabling `MATERIALS_ENABLED`.
7. **Commercial Clearance:** Obtain explicit commercial redistribution licenses and GST/tax registration review before any monetization.
