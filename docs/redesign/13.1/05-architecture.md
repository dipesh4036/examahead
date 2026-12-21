# Phase 13.1 — Architecture

## Active Directory Structure
```text
src/
  app/
    globals.css
    layout.tsx          (minimal root HTML/body + globals.css import)
    page.tsx            (renders only <main>ExamAhead</main>)
  components/
    reui/
      alert.tsx
      badge.tsx
      frame.tsx
  features/             (existing feature queries, schemas, types, pure utils)
  lib/                  (existing shared DAL, db, security, dates, errors)
  server/               (existing repositories, scrapers, auth, tests)
```

## Boundaries
- Registry UI primitives live strictly under `src/components/reui/` with zero business logic.
- `src/components/ui/`, `src/components/shared/`, and `src/components/layout/` remain absent.
- `bun run arch:check` verified `154 files scanned, 0 cycles, 0 boundary violations, 0 unsafe casts`.
