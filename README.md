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
| `[ OPENING HOURS ]` | `content/site.ts` → `contact.hours` | Shown in Visit. For schema.org use a format like `Mo-Su 08:00-01:00` |
| `[ PHONE ]` | `content/site.ts` → `contact.phone` | schema.org only. Remove it if there's no phone |
| `[ SITE URL ]` | `content/site.ts` → `url` | Real domain. Used for canonical URLs, Open Graph and schema.org |
| `[ One or two lines about the space… ]` | `content/home.ts` → `ourCorner.side` | Copy from the client |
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

### Hero cup: still image first

The hero shows a still picture of the cup straight away (`public/images/hero/cup-still-*.webp`), then fades
to the live 3D cup once it has loaded: desktop as soon as the preloader lifts, phones / tablets after the
page has loaded, on the first scroll / touch or ~3 s of quiet, and only on capable devices (not with data
saver on, a slow-2g/2g connection, under 4 GB of memory or under 4 processor cores; see
`components/three/device-gate.ts`). Devices that skip the 3D keep the still. Add `?debug=1` to the address to
see a corner label: still or 3D, the pixel ratio the cup draws at, and fps.

The live cup draws at the screen's full pixel ratio (up to 3) and steps it down by itself if frames get slow.
The stills are rendered from the real 3D scene at a ladder of exact pixel sizes (`components/home/cup-stills.ts`),
each drawn the way the live cup draws that size, so the fade from still to live doesn't show.
**Re-render them whenever the cup GLB, `stay-cup-scene.js`, the lighting or the cup look in
`components/home/hero-tuning.ts` change:**

```
npm run render:cup-still
```

(needs Google Chrome; no extra packages.)

### 3D lighting (baked)

The cup and the V60 film share one "room" lighting map. Building it in the browser meant compiling several big
shaders at once (about a second's freeze on a phone), so it is made once ahead of time and loaded from
`public/lighting/room-light.bin` (~215 KB). It is exactly what three.js's `PMREMGenerator.fromScene(new RoomEnvironment(), 0.04)`
makes. If the file can't be loaded, both scenes build it the old way. Re-make it after a three.js upgrade or a lighting change:

```
npm run bake:lighting
```

### V60 film: 3D or stills

The "our corner" film (`components/home/V60Film.tsx`, scene in `components/three/V60FilmScene.tsx`) uses the same
device rule as the hero cup (`components/three/device-gate.ts`). Capable devices get the 3D: from about 3 screens
away it gets itself ready in small steps at quiet moments (browser idle, nobody scrolling), and from about 1.5
screens the steps stop waiting, so there's no freeze on arrival. Its sharpness follows the screen (up to 2x) and
steps down by itself if frames get slow. Devices that fail the rule, and reduced motion, get five still images
of the shots instead (`public/images/film/`), cross-faded as you scroll. Re-render them when the film's model,
shots or words change (the site must be running):

```
npm run render:film-stills -- http://localhost:3000
```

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
any text colour (roast on cream, cream on dark). The original `logo.png` and the single letters
(`s.png`, `t.png`, `a.png`, `y.png`, `dot.png`) are kept in `design/source-images/brand/` (not served).
To swap in an SVG: replace the file and update the `logo-mask` utility in `app/globals.css` (and the
aspect ratio in `components/ui/Logo.tsx`).

### Email sign-up (Brevo)

The footer's "be a regular." form posts to `app/api/subscribe/route.ts`, which uses Brevo's **double opt-in**:
Brevo emails a "confirm" link, and only people who click it join the list. Set these in Vercel → Settings →
Environment Variables (and in `.env.local` for testing):

| Variable | Where to find it |
|---|---|
| `BREVO_API_KEY` | Brevo → SMTP & API → API keys |
| `BREVO_LIST_ID` | Brevo → Contacts → Lists (the number of the list) |
| `BREVO_DOI_TEMPLATE_ID` | Brevo → Campaigns → Templates: a template with the `{{ doubleoptin }}` confirm link (tag it "optin") |
| `BREVO_DOI_REDIRECT_URL` | optional: where people land after confirming (default: the homepage) |

Without them the form answers "sign-ups open soon". The route only accepts JSON from the site itself,
and allows 5 tries per 10 minutes per visitor.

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
