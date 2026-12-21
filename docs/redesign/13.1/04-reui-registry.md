# Phase 13.1 — ReUI Registry & Initial Primitives

## `components.json` Configuration
- `style`: `"base-nova"`
- `rsc`: `true`
- `tsx`: `true`
- `tailwind.css`: `"src/app/globals.css"`
- `tailwind.baseColor`: `"neutral"`
- `tailwind.cssVariables`: `true`
- `iconLibrary`: `"lucide"`
- `aliases.ui`: `"@/components/reui"`
- `registries["@reui"]`: `"https://reui.io/r/{style}/{name}.json"`

## Installed Free ReUI Primitives (`src/components/reui/`)
1. `src/components/reui/badge.tsx` (`@reui/badge`) — verified available and installed.
2. `src/components/reui/alert.tsx` (`@reui/alert`) — verified available and installed.
3. `src/components/reui/frame.tsx` (`@reui/frame`) — verified available and installed.

All 3 requested primitives were available in `base-nova`; no unavailable items required manual recreation, and no other registry components were installed.
