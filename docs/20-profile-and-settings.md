# 20 — Profile & Settings (`/me/profile`, `/settings`)

## Profile (`/me/profile`)
- Editable sections: `Personal` (name, DOB, gender, reservation category, Gujarat domicile), `Education` (add/remove multiple qualifications + certifications), `Experience` (work experience, computer qualification, languages), and `Preferences` (exams, authorities, locations).
- Live completeness calculation derived strictly from actual completed fields.
- Privacy boundary: excludes Aadhaar, document scans, and sensitive government IDs.

## Settings (`/settings`)
- Language (`English` / `ગુજરાતી`), Theme (`Light` / `Dark` / `System`), Notification & Dashboard preferences, and `Reset Demo Data` with confirmation dialog.

## Future Backend Integration
- Replace `localStorage` persistence in `DashboardContext` with authenticated user API endpoints while preserving the typed contracts in `src/features/workspace/types.ts`.
