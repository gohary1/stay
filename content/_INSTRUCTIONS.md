# Content Configuration Instructions

## Quick start

1. Duplicate `_EXAMPLE.ts` and rename it `client-config.ts`
2. Fill in all required fields (marked with no `?`)
3. Set optional fields to `undefined` to omit sections
4. Import the config in your page: `import config from "@/content/client-config"`

## Required fields

- `meta.projectName` — internal project identifier
- `meta.service` — determines default sections rendered
- `meta.theme` — visual identity (see `lib/themes.ts`)
- `event.date` — ISO date string: `"2025-09-14"`

## Theme options

| Key | Name | Best for |
|-----|------|----------|
| `black-gold` | Black & Gold Luxury | High-end weddings, galas |
| `blush-ivory` | Blush & Ivory Romance | Weddings, anniversaries |
| `midnight-silver` | Midnight & Silver | Corporate, tech events |
| `obsidian-white` | Obsidian & White | Brand, product, minimal |

## Effects toggle

Set any effect to `false` to completely exclude it from the bundle.
Set to `true` to include and activate it.

## Language support

- `"en"` — English only
- `"ar"` — Arabic only (RTL)
- `"both"` — Bilingual with language switcher
