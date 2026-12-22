# Phase 13.6.1 — Production Feature Configuration

All high-risk features default to **fail-closed (`false`)** in `src/lib/feature-controls.ts`:

| Env Variable | Default | Purpose |
|---|---|---|
| `SOURCE_INGESTION_ENABLED` | `false` | Master switch for automated government portal scraping |
| `RESTRICTED_SOURCE_PUBLICATION_ENABLED` | `false` | Controls whether restricted sources can be published |
| `PDF_DOWNLOAD_ENABLED` | `false` | Controls automated PDF downloading (requires `SOURCE_INGESTION_ENABLED=true`) |
| `OCR_PROCESSING_ENABLED` | `false` | Controls OCR workers (requires `PDF_DOWNLOAD_ENABLED=true`) |
| `GEMINI_PROCESSING_ENABLED` | `false` | Controls external Gemini API calls (requires `PDF_DOWNLOAD_ENABLED=true`) |
| `MATERIALS_ENABLED` | `false` | Master switch for community study materials |
| `MATERIALS_UPLOADS_ENABLED` | `false` | Community file upload APIs |
| `MATERIALS_DOWNLOADS_ENABLED` | `false` | Community file download APIs |
| `PUBLIC_REGISTRATION_ENABLED` | `false` (Phase 13.10) | Set to `"true"` explicitly to allow **new** Google OAuth account registration (existing accounts can still sign in and complete optional profile onboarding via `POST /api/onboarding`) |
