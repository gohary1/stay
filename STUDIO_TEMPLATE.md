# Studio Template Reference

## Project types supported

| Type | Theme suggestion | Key effects |
|------|-----------------|-------------|
| Wedding | `blush-ivory` or `black-gold` | particles, pinnedTimeline, horizontalGallery, customCursor |
| Brand event | `obsidian-white` or `midnight-silver` | pageTransition, cursorGlow, scrollFrameAnimation |
| Product showcase | `obsidian-white` | particles, horizontalGallery, pageTransition |
| Corporate | `midnight-silver` or `obsidian-white` | pinnedTimeline, customCursor |
| Anniversary | `black-gold` or `blush-ivory` | horizontalGallery, particles |

## Cloning workflow

1. `xcopy "studio-master-template" "client-name" /E /I /H`
2. `cd client-name && npm install`
3. Copy `.env.example` → `.env.local`, fill values
4. Create `content/client-config.ts` from `content/_EXAMPLE.ts`
5. Drop assets into `public/assets/`
6. Run `npm run dev` and preview

## Deployment

- Push to private GitHub repo for each client
- Connect repo to Vercel — analytics activate automatically
- Set env vars in Vercel dashboard

## Theme application

Themes live in `lib/themes.ts`. To apply a theme globally, read the theme object
in your root component and pass CSS variables or Tailwind classes accordingly.

## Adding new effects

1. Create the component in the appropriate `effects/` subfolder
2. Export it from the subfolder's index if one exists
3. Document it in `effects/INDEX.md`
4. Wire it to `ClientConfig.effects` in `lib/types.ts`
