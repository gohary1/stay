# stay. — for another cup

Website for **stay.**, a cozy coffee place in Egypt ([@stay.coffeeplace](https://instagram.com/stay.coffeeplace)).
First draft: two pages, `/` and `/menu`.

Stack: Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Framer Motion · Lenis · GSAP (installed, not used yet).

```bash
npm install
npm run dev      # http://localhost:3000 (or the next free port it prints)
npm run build    # production build — run before deploying
```

Deploy: push to GitHub and import the repo in Vercel. No env vars are needed.

---

## Placeholders to fill

Everything still to fill is written in `[ SQUARE BRACKETS ]`. To find them all: search the project for `[ `.

| Placeholder | File | Notes |
|---|---|---|
| `[ ADDRESS ]` | `content/site.ts` → `contact.address` | Shown in Visit and in schema.org |
| `[ CITY ]` | `content/site.ts` → `contact.city` | schema.org only |
| `[ OPENING HOURS ]` | `content/site.ts` → `contact.hours` | Shown in Visit. For schema.org use a format like `Mo-Su 08:00-01:00` |
| `[ PHONE ]` | `content/site.ts` → `contact.phone` | schema.org only. Remove it if there's no phone |
| `[ GOOGLE MAPS LINK ]` | `content/site.ts` → `contact.mapsUrl` | Paste the full Google Maps share link for the "get directions" button |
| `[ SITE URL ]` | `content/site.ts` → `url` | Real domain. Used for canonical URLs, Open Graph and schema.org |
| `[ One or two lines about the space… ]` | `content/home.ts` → `ourCorner.side` | Copy from the client |
| `[ map — styled in cream & brown ]` | `components/home/Visit.tsx` | Swap the placeholder for an embedded or static map |
| `[ OG IMAGE ]` | `app/opengraph-image.tsx` | Currently a generated cream card with the logo. For a photo: delete this file and add `app/opengraph-image.jpg` (1200×630) |

### Photos

Photos are dashed placeholders for now. Each one has its target path in `content/home.ts`
(`data-src` on the placeholder element shows it too). Drop the photos into `public/images/` with these names:

| File | Section |
|---|---|
| `signature-chai-latte.jpg` | Signatures |
| `signature-honey-cinnamon-latte.jpg` | Signatures |
| `signature-banana-latte.jpg` | Signatures |
| `signature-strawberry-cream-matcha.jpg` | Signatures |
| `signature-clouded-americano.jpg` | Signatures |
| `corner-space.jpg` | Our corner: the space (arched top) |
| `corner-window-seat.jpg` | Our corner: a cozy seat by the window (arched bottom) |

Then replace `<ImagePlaceholder … />` with `next/image` (`<Image src alt fill className="object-cover" />`)
inside the same shaped wrapper.

### Hero 3D cup

The hero shows `public/models/stay_cup_animated.glb` (path set in `content/home.ts` → `hero.model`).
- `components/home/HeroCup.tsx`: the blob wrapper and the "drag to turn me." hint. Renders `StayCup` client-only.
- `components/three/StayCup.tsx` + `stay-cup-scene.js`: the self-contained three.js scene (lights, tone mapping,
  drag to tip, level/sloshing coffee, floating ice, topper spin on hover). Don't edit these or add lights/controls
  around them; tune with the `coffeeBrightness` and `exposure` props only.
- The canvas uses `touch-action: none`, so on phones the blob is capped at 300px wide to leave room to scroll past.

### Our corner 3D pour

The "our corner" roast stage plays `public/models/stay_pour_animated_v6.glb` (copy in `content/home.ts` → `ourCorner.pour`,
the four v60 steps in `ourCorner.steps` — confirm with client before launch).
- `components/home/OurCorner.tsx`: the stage, the steps and the scroll story (stage pins from 768px, steps light up 01→04).
  `components/home/CornerPour.tsx`: the model box, glow colours and sticker. `components/three/PourScene.tsx`: the three.js
  scene. It plays the GLB's `PourLoop`, frames the whole loop automatically, draws the warm glow as the scene background,
  pushes the camera in with scroll, orbits a few degrees toward the mouse, pauses off-screen,
  and shows a still frame with reduced motion. No drag, so phones scroll normally over it.

### Logo

`public/images/brand/logo-mark.png` is the logo with the white background removed. It's drawn as a CSS mask, so it takes
any text colour (roast on cream, cream on dark). The original is `logo.png`. The single letters
(`s.png`, `t.png`, `a.png`, `y.png`, `dot.png`) are kept for later animation work.
To swap in an SVG: replace the file and update the `logo-mask` utility in `app/globals.css` (and the
aspect ratio in `components/ui/Logo.tsx`).

---

## Where things live

### Content (all copy and data, with no text inside components)

| File | What |
|---|---|
| `content/menu.ts` | **The menu.** Every item, price, size, Signature / Cubes & Blended flag. Homepage and `/menu` both read from here |
| `content/home.ts` | Homepage copy, one block per section, in page order |
| `content/menu-page.ts` | `/menu` page copy |
| `content/site.ts` | Brand, contact details, nav and footer links, SEO text, small UI words ("from", "Regular", "LE"…) |

### Homepage sections (`app/page.tsx` assembles them)

| # | Section | File |
|---|---|---|
| 1 | Nav | `components/layout/Nav.tsx` |
| 2 | Hero | `components/home/Hero.tsx` |
| 3 | Why stay (roast band) | `components/home/WhyStay.tsx` |
| 4 | Signatures | `components/home/Signatures.tsx` |
| 5 | Menu preview (tabs) | `components/home/MenuPreview.tsx` |
| 6 | Make it yours | `components/home/MakeItYours.tsx` |
| 7 | Our corner `#corner` | `components/home/OurCorner.tsx` |
| 8 | Visit `#visit` | `components/home/Visit.tsx` |
| 9 | Footer | `components/layout/Footer.tsx` (`size="full"`) |

### Menu page (`app/menu/page.tsx`)

| Part | File |
|---|---|
| Cherry header + nav + intro | `components/menu/MenuHeader.tsx` |
| Sticky category pills | `components/menu/CategoryNav.tsx` |
| One category section | `components/menu/MenuSection.tsx` |
| Closing line | `components/menu/MenuClosing.tsx` |
| Short footer | `components/layout/Footer.tsx` (`size="short"`) |

### Building blocks (`components/ui/`)

`Button` (primary / secondary, link or button) · `Logo` · `Typography` (`Label`, `Heading`, `Hand`) ·
`Badges` (`SignatureBadge`, `CubesTag`) · `PricePill` + `SizesLine` · `MenuRow` · `ImagePlaceholder` ·
`Container` + `BlobCard`. Icons: `components/icons/Icons.tsx` (`CupIcon`, `HouseIcon`).

### Design tokens

`app/globals.css` → `@theme` (Tailwind v4 has no `tailwind.config`): colours (`bg-roast`, `text-espresso`…),
fonts (`font-display` Sour Gummy, `font-hand` Caveat, `font-sans` DM Sans — all self-hosted from `app/fonts/`), type sizes (`text-hero`, `text-h2`,
`text-statement`, `text-label`, `text-body-lg`) and blob shapes (`blob-a` … `blob-d`, `blob-hero`).
If you add a new `--text-*` size, add it to `lib/utils.ts` too, so `cn()` doesn't confuse it with a colour.

### SEO

Titles and descriptions: `app/layout.tsx` and `app/menu/page.tsx`, with text from `content/`. schema.org
`CafeOrCoffeeShop` JSON-LD: `lib/jsonld.ts`, rendered on the homepage.

---

## Animation hooks (for the next pass)

- `components/motion/Reveal.tsx`: the only scroll animation right now (fade + 24px slide-up, once,
  turned off for reduced-motion). Every section uses it, so changing it here changes the whole site.
- `components/motion/SmoothScroll.tsx`: Lenis (smooth wheel and anchor links). Hook GSAP ScrollTrigger in here.
- Every section and key element has a `data-anim="…"` attribute (`hero`, `hero-sticker`, `signature-card`,
  `menu-row`, `category-nav`…) for GSAP to target.

The old studio-template folders (`effects/`, `lib/themes.ts`, `lib/gsap.ts`, `content/_EXAMPLE.ts`) aren't used
by the site. They're left in place for reference. See `STUDIO_TEMPLATE.md`.
