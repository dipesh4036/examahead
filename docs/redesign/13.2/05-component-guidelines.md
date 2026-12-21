# Phase 13.2 — Component Guidelines

## ReUI Primitives (`src/components/reui/`)
- `Frame` (`FrameHeader`, `FrameTitle`, `FrameDescription`, `FramePanel`, `FrameFooter`): Primary section container. Never nest `Card` inside `Frame` or `Frame` inside `Frame`.
- `Badge`: Status and category indicators (`default`, `secondary`, `outline`, `success-light`, `warning-light`, `destructive-light`, `info-light`).
- `Alert` (`AlertTitle`, `AlertDescription`): Inline status, verification, missing-data, and urgent deadline notices.

## Rules
- All component colors flow through semantic tokens in `src/app/globals.css`.
- No hardcoded hex values inside application components.
- No duplicate UI libraries or custom replacements for registry components.
