# ExamAhead — Product Context (`PRODUCT.md`)

## Product Identity
- **Name:** ExamAhead
- **Tagline:** Know what's next. Prepare better. (`આગળ શું છે તે જાણો. વધુ સારી તૈયારી કરો.`)
- **Positioning:** Independent Gujarat government examination companion — never a government portal, never implies official affiliation, never submits applications on behalf of users.
- **Languages:** English and Gujarati (equal first-class support, `Asia/Kolkata` IST timezone).

## Users & Jobs to Be Done
**Primary Audience:** Gujarat government exam aspirants preparing for GPSC, GSSSB, GPSSB, OJAS, GPRB, SEB, High Court, and Municipal recruitments.

| User Goal | Primary Surface | Current State |
|---|---|---|
| Discover active government recruitments | `/jobs`, `/jobs/[slug]` | Publicly accessible; currently mixes non-recruitment notices into `/jobs` |
| Check personal eligibility | `/jobs/[slug]`, `/me/profile` | Deterministic evaluator (`eligible`, `not_eligible`, `needs_verification`) |
| Track upcoming deadlines & exam dates | `/exams/calendar`, `/dashboard` | Interactive calendar + `.ics` export; currently uses hardcoded `09 Dec 2026` reference date |
| Follow official updates & corrigenda | `/updates`, `/updates/[slug]` | Categorized feed (`admit-cards`, `results`, `answer-keys`, `corrigendum`, etc.) |
| Access syllabus & previous question papers | `/preparation`, `/preparation/syllabus`, `/preparation/papers`, `/exams/[slug]` | Paper library populated (4 GPSC PDFs); syllabus table currently 0 rows |
| Manage personal applications & saved items | `/me/applications`, `/me/saved`, `/me/documents`, `/me/notifications` | Protected behind Google OAuth + onboarding |

## Core Product Principles
1. **Honest Provenance:** Unknown dates, vacancies, salaries, and eligibility rules remain `null` / "Not published" — never fabricated.
2. **Informational Eligibility:** Eligibility checks explain criterion-by-criterion reasoning and always yield `Needs Verification` when mandatory evidence is missing.
3. **Operate-Mode Clarity:** Aspirants come to scan deadlines, verify qualifications, and open official PDFs quickly — clarity and density outrank decorative marketing flourish.
4. **₹0 Budget & Privacy First:** No paid APIs, no Aadhaar/certificate uploads, no sensitive PII in browser storage.
