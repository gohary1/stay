# Project

- Website for **stay.**, a coffee place (client project). Next.js App Router + TypeScript.
- Always write the brand as lowercase **stay.** with the period. Voice: lowercase, warm, short.

# Brand

- Colours: cream `#FCFCE4`, roast `#3A1914`. Use the existing CSS variables/tokens. Don't invent new colours.
- Fonts: **Sour Gummy** (headlines) and **DM Sans** (body), self-hosted with `next/font/local` from the woff2 files in the repo.
  Never link Google Fonts or any font CDN.

# 3D cup

- The project's copy of stay-cup-scene.js and StayCup.tsx is now the master copy. Edit it carefully, and describe every change in the commit message.
- After any change to these files, also copy them to F:\blender\stay_cup\web\ (overwrite), so the Blender folder stays in sync.
- The GLB in /public/models/ is the master model. Don't replace it with the file from F:\ unless I say so.
- Never put touch-action: none on or around the cup.
# Motion and accessibility

- Every animation respects `prefers-reduced-motion`.
- Animate `transform` and `opacity` only.
- Decorative elements get `aria-hidden="true"` and `pointer-events: none`.
- Headings are real text, never text inside images.
- Check 1440, 1024, 768, 390 and 320 px wide. No horizontal scrollbar at any width.

# Reporting

- Explain what you changed and why in plain, simple words (I'm not a developer by trade).
- End every task with the list of files you changed.