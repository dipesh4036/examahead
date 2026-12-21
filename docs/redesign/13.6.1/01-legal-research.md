# Phase 13.6.1 — Legal Research

Reviewed on: **2026-12-21**

> **Disclaimer:** This document records technical and statutory research for engineering compliance. It does not constitute formal legal advice; professional legal counsel must review before commercial launch.

## Applicable Indian Statutes & Rules

1. **Indian Copyright Act, 1957 (Section 52(1)(q))**
   - Section 52(1)(q)(i) permits reproduction/publication of matter published in an Official Gazette (except an Act of a Legislature without commentary), and Section 52(1)(q)(iii) covers reports of legislative/government-appointed bodies unless prohibited by the Government.
   - **Portal-level restriction:** Individual government portals (notably `gpsc.gujarat.gov.in/Policies`) explicitly prohibit copying, modifying, downloading, publishing, republishing, or commercial redistribution of website content without prior explicit permission, while permitting direct hyperlinking.
   - **Engineering rule:** Prefer external official links and independently written factual metadata summaries over full-text or PDF republication.

2. **Information Technology Act, 2000 & IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021**
   - Requires publishing Privacy Policy, Terms & Conditions, and Grievance Officer contact details (India-based).
   - Standard Grievance Officer timelines: acknowledge complaints within **24 hours**, resolve within **15 days**, and cooperate with lawful government orders within **72 hours** (with accelerated takedown windows for sensitive/unlawful content).
   - Implemented `/privacy-policy`, `/terms-and-conditions`, `/contact`, and `/report-incorrect-information`, plus emergency content-unpublish (`POST /api/admin/unpublish`).

3. **Digital Personal Data Protection Act, 2023 (DPDP Act) & DPDP Rules, 2025**
   - MeitY notified the **DPDP Rules, 2025** in November 2025 with staggered enforcement.
   - Core obligations implemented: clear purpose-bound privacy notice, data minimization, consent withdrawal (`POST /api/profile/consent`), data access/export (`GET /api/profile/export`), erasure (`DELETE /api/profile`), and **Section 9 minor safeguard** rejecting onboarding for users under 18 (`isAtLeast18YearsOld`) without verifiable parental consent.

4. **State Emblem of India (Prohibition of Improper Use) Act, 2005 & Rules, 2007**
   - Sections 3–4 prohibit unauthorized use of the State Emblem (Lion Capital of Ashoka) or government seals/branding in a manner implying government endorsement or for trade/business.
   - ExamAhead uses independent branding only and displays the mandatory independence disclaimer in the global footer (`SiteFooter`) and every recruitment detail panel.

5. **International Privacy Considerations**
   - ExamAhead targets candidates in Gujarat, India. No cross-border marketing or EEA-targeted tracking is performed; however, Google OAuth, Vercel, and Neon PostgreSQL process data under their respective regional/global DPAs.
