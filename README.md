# Studio Master Template

Premium digital experience studio — master template.
Clone this for every new client project.

## Start a new client project

```
cd C:\Projects
xcopy "studio-master-template" "client-name" /E /I /H
cd client-name
npm install
cp .env.example .env.local
```

## Configure the client

1. Fill `content/client-config.ts` using `content/_EXAMPLE.ts` as reference
2. Select effects in the config `effects` object — set unused ones to false
3. Choose theme in `meta.theme` — see `lib/themes.ts` for options
4. Add client assets to `public/assets/`

## Deploy

```
vercel --prod
```

## Packages included

- Next.js + TypeScript + Tailwind
- GSAP + ScrollTrigger + Draggable
- Lenis smooth scroll
- Framer Motion
- React Three Fiber + Drei + Three.js
- Vercel Analytics + Speed Insights
- clsx + tailwind-merge

## Effects library

See `effects/INDEX.md` for full catalogue of available effects.
