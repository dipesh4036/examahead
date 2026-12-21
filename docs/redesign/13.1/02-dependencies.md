# Phase 13.1 — Installed Dependencies

## Added `dependencies`
| Package | Version | Purpose |
| --- | --- | --- |
| `@base-ui/react` | `^1.10.0` | Headless Base UI primitives required by ReUI `base-nova` |
| `class-variance-authority` | `^0.7.1` | Variant styling for ReUI primitives (`badge`, `alert`, `frame`) |
| `cn` | `^0.5.2` | Classname utility declared by ReUI registry items |
| `lucide-react` | `^1.94.0` | Icon library configured in `components.json` |

## Added `devDependencies`
| Package | Version | Purpose |
| --- | --- | --- |
| `tailwindcss` | `^4.3.5` | Tailwind CSS v4 core |
| `@tailwindcss/postcss` | `^4.3.5` | Official Tailwind CSS v4 PostCSS plugin |
| `postcss` | `^8.5.35` | PostCSS runner required by Next.js + `@tailwindcss/postcss` |

## Excluded / Not Installed
- No stock shadcn UI components installed.
- No `@radix-ui/*`, `gsap`, `framer-motion`, `recharts`, `sonner`, `next-themes`, or `tw-animate-css` installed.
- `shadcn` was invoked transiently via `bunx --bun shadcn@latest` as registry CLI tooling only and is not in `package.json`.
