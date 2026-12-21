# Phase 13.7 — Production Readiness (Outside Local Machine)

- **Why not Vercel Serverless:** Vercel serverless functions do not include `poppler-utils` or `tesseract-ocr` native binaries and have strict bundle/execution limits.
- **Free Open-Source Production Architecture:**
  1. **Vercel App / Cron:** Continues serving Next.js SSR, APIs, and `unpdf` pure-JS text extraction for standard Unicode PDFs.
  2. **GitHub Actions Scheduled Worker (Free tier) or Self-Hosted Docker Worker:** Installs `apt-get install -y poppler-utils tesseract-ocr tesseract-ocr-guj` on Ubuntu runner/container to run `runIdempotentRecruitmentRecovery({ fetchPdfs: true })` on scanned/legacy-font PDFs without paid OCR SaaS infrastructure.
