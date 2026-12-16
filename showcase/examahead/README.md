# ExamAhead — Isolated Stageshow Product Walkthrough

Isolated local product demonstration using Stageshow v1.1.1 (`benjitaylor/skills` commit `299140fafd08df55a9c234e610c3f64af3f45531`, MIT License — see `LICENSE` and `NOTICE.md`).

This showcase is **not** bundled into ExamAhead's Next.js production routes, makes zero API/database/auth calls, and uses fictional sample demonstration data only.

## Scenes
1. **A. Discover & Track (`DiscoverAndTrack.tsx`)** — `1000 × 520` wide (`358 × 320` compact): `Discover Jobs` → `Details` → `Needs verification` eligibility & official source → `Save job` → `Saved`.
2. **B. Never Miss a Deadline (`CalendarDeadlines.tsx`)** — `720 × 340` wide (`358 × 300` compact): `Exam Calendar` → `Agenda` → read-only official deadline detail.
3. **C. Personal Application Tracker (`ApplicationTracker.tsx`)** — `720 × 340` wide (`358 × 300` compact): `My Applications` → stage selector → `Admit Card Ready` (explicitly manual personal status).

## Local Preview (One Command)
```bash
bun run showcase/examahead/preview-server.ts
```
Then open `http://127.0.0.1:4173` in your browser.

Direct capture routes for `film.mjs`:
- `http://127.0.0.1:4173/?capture=discover`
- `http://127.0.0.1:4173/?capture=calendar`
- `http://127.0.0.1:4173/?capture=tracker`
