# Project

- Website for **stay.**, a coffee place (client project). Next.js App Router + TypeScript.
- Always write the brand as lowercase **stay.** with the period. Voice: lowercase, warm, short.

# Brand

- Colours: cream `#FCFCE4`, roast `#3A1914`. Use the existing CSS variables/tokens. Don't invent new colours.
- Fonts: **Sour Gummy** (headlines) and **DM Sans** (body), self-hosted with `next/font/local` from the woff2 files in the repo.
  Never link Google Fonts or any font CDN.

# 3D cup – do not edit

- `stay-cup-scene.js`, `StayCup.tsx` and `/public/models/stay_cup_animated.glb` are built outside this repo.
  Source folder: `F:\blender\stay_cup\web\`. Never edit them by hand. To update, copy them over from that folder.
  If a task seems to need a change inside them, stop and tell me instead.
- Keep only one GLB in `/public/models/` (the latest).
- The cup loads client-side only (`dynamic(..., { ssr: false })`). Its box has a fixed size from the start (no layout shift).
- Never put `touch-action: none` on or around the cup (it blocks page scrolling on phones).

# Motion and accessibility

- Every animation respects `prefers-reduced-motion`.
- Animate `transform` and `opacity` only.
- Decorative elements get `aria-hidden="true"` and `pointer-events: none`.
- Headings are real text, never text inside images.
- Check 1440, 1024, 768, 390 and 320 px wide. No horizontal scrollbar at any width.

# Reporting

- Explain what you changed and why in plain, simple words (I'm not a developer by trade).
- End every task with the list of files you changed.