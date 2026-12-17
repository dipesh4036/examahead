# Phase 12.2.6 — Upload Security & Privacy

- **Anonymous Public Authorship:** `PublicMaterialDto` exposes `authorLabel: "Anonymous"` and never leaks `uploaderId`, email, original filename, `storageKey`, `sha256`, or moderation notes.
- **Quarantine & Immutable Seal:** Uploads go directly to `quarantine/<uuid>.pdf` via short-lived signed PUT, then `completeMaterialUpload` validates size (`headObject === declaredBytes`), `%PDF-` signature, `%%EOF`, rejects `/Encrypt`, `/JavaScript`, `/JS`, `/Launch`, `/OpenAction`, computes SHA-256, and copies immutably (`if-none-match: *` + `copy-source-if-match`) to `sealed/<uuid>.pdf`.
- **Scan Separation:** `completeMaterialUpload` sets `scanVerdict = NOT_SCANNED`; `moderateMaterial` refuses `APPROVED` unless `scanVerdict === "CLEAN"`. Manual review never substitutes for malware scanning.
- **Atomic Quotas:** `MaterialQuotaLedger` uses `Serializable` transactions with retry on `P2034` to enforce `5`/day, `50 MiB`/user, and `5 GB` global budgets.
