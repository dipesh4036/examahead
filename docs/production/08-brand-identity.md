# 08 — Brand Identity & Gemini Nano Banana Pro Prompts

**Status:** **BLOCKED (Awaiting Owner Concept Generation & Selection)**  
Existing brand assets (`public/brand/favicon.svg`, `logo-light.svg`, `logo-dark.svg`, `logo-mono-dark.svg`, `logo-mono-light.svg`, `src/components/brand/logo.tsx`, `src/app/layout.tsx`) are **preserved untouched** until the owner generates concepts with Google **Nano Banana Pro (`gemini-3-pro-image`)** and approves a direction.

---

## 1. Audit of Current Brand Assets
- `src/components/brand/logo.tsx`: Architectural stepwell-portal SVG (`30×30`, `viewBox="0 0 32 32"`) with `ExamAhead` wordmark, `collapsed` mode, and `light` / `dark` / `mono-dark` / `mono-light` variants.
- `public/brand/`: 5 SVG assets (`favicon.svg`, `logo-light.svg`, `logo-dark.svg`, `logo-mono-dark.svg`, `logo-mono-light.svg`). No raster PNG/ICO exports yet (`16×16`, `32×32`, `180×180` apple-touch-icon).
- `src/app/layout.tsx`: `icons: { icon: "/brand/favicon.svg" }`.

---

## 2. Ready-to-Use Owner Prompts (Nano Banana Pro / `gemini-3-pro-image`)

### Prompt A — Explore Three Distinct Logo Directions
```text
Act as a senior brand identity designer. Design three original minimalist logo concepts for ExamAhead, an independent Gujarat government recruitment and exam preparation companion. The brand helps aspirants discover verified opportunities, understand eligibility, prepare and track personal deadlines. It must communicate forward thinking, clarity, preparation, trust and steady progress, not government authority.

Create three clearly distinct design directions: A) a custom geometric E monogram with forward steps formed through negative space; B) a simple rising path / open-page form that suggests moving ahead; C) a distinctive abstract mark combining direction and structured preparation without literal exam objects. Do not combine all ideas into one mark. Each should have a confident silhouette, a distinctive recognisable shape, optical balance, compact geometry, consistent visual weight and few simple shapes. Avoid generic graduation caps, shields, official seals, checkmark-in-circle clichés, laurel wreaths, books with too much detail and ordinary arrow clip art.

Visual system: modern academic editorial identity, premium but friendly. Primary deep forest #233B2E, warm ivory #F7F5EE, restrained brass accent #B59B62. Use flat solid fills, maximum two ink colors, and a strong single-color version. Dark mode must work on #0F1612 with light ivory #ECEAE0 or accessible brass #C8B07A. No gradients, glows, 3D, shadows, textures, glass effects, metallic effects, mockup photography, devices or official government symbols.

Present a clean exploration sheet with three evenly spaced concepts on warm ivory. For each, show the icon alone, a horizontal wordmark with the exact case-sensitive text ExamAhead, and a small monochrome icon. Typography should be custom-feeling, clear and refined; align with the product's Instrument Serif brand treatment or a clean modern typeface that complements Geist. Do not put the tagline inside the icon. The symbol must remain recognizable at 16 by 16 pixels. No extra slogans or placeholder text. Precision matters more than decoration. Make the concepts visually distinct from existing educational/government logos. This is an original logo concept sheet, not an imitation of another company.
```

### Prompt B — Refine Selected Logo (Attach Chosen Concept)
```text
Refine the attached chosen ExamAhead logo concept into a final identity system. Preserve its exact core silhouette and visual idea; do not invent a new symbol. Simplify intersections, balance the negative space, remove fragile thin lines, and align the geometry optically. Make it recognizable at 16px and as a 24px app-sidebar icon.

Produce a clean icon-only square version with a centered mark and adequate clear space, and a separate horizontal ExamAhead wordmark reference. Use deep forest #233B2E on warm ivory #F7F5EE, with an optional restrained solid brass #B59B62 accent only when legible. Also show monochrome black and white variants for light/dark adaptation. Exact wordmark: ExamAhead. No tagline in the icon. Crisp flat vector-like geometry, solid fills, no fake SVG markup, no shadows, gradients, outlines with tiny gaps, perspective or mockups. Keep the reference as a flat high-resolution image suitable for faithful manual SVG reconstruction. Ensure consistent shapes across all variants.
```

### Prompt C — Generate Favicon (Attach Approved Icon)
```text
Using the attached final approved ExamAhead icon, create a favicon-ready icon that is recognizably the same brand. Do not change the core symbol, add letters or draw a new logo. Optimize only for small sizes: simplify tiny gaps, strengthen the silhouette, center it optically in a 1:1 square with roughly 12 percent safe padding. Use a flat deep forest #233B2E solid mark on warm ivory #F7F5EE, or an inverse ivory mark on a solid forest square if that is clearer. No wordmark, tagline, fine text, gradient, shadows, borders or decorative background. Output a clean square image; provide true transparency if available, otherwise a single uniform solid background. It must remain identifiable at 16, 32 and 48 pixels. Keep every shape clean, consistent and easy to convert into an SVG.
```

---

## 3. Next Step After Owner Selection
Once the owner generates the concepts in Gemini UI / AI Studio (`gemini-3-pro-image`) and approves one mark, reconstruct it into clean SVG paths (`public/brand/logo-mark.svg`, `logo.svg`, `favicon.svg`) + PNG/ICO (`16×16`, `32×32`, `180×180`), update `src/components/brand/logo.tsx` and `src/app/layout.tsx`, and verify light/dark/16px/32px rendering.
