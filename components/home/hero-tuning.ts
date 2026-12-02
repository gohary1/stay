/**
 * Hero look-and-feel numbers, per screen size, all in one place.
 * Production reads these as they are. In development, /?tune opens a slider panel
 * (components/home/dev/TunePanel.tsx) that edits the set for the screen you're on; its "copy values"
 * button gives back JSON with exactly this shape, so a tuned set can be pasted straight in here.
 *
 *   phone      < 768px      sizes in vw (share of the screen width), so one value fits every phone
 *   tablet     768–1023px   sizes in vw
 *   laptop     ≥ 1024px     cup size in px, tuned at `screenWidth`
 *   bigScreen  ≥ 1024px     cup size in px, tuned at `screenWidth`
 *
 * Desktop blends smoothly between the laptop and bigScreen sets: at laptop.screenWidth the hero looks
 * exactly like `laptop`, at bigScreen.screenWidth exactly like `bigScreen`, in between it's a mix.
 * Below / above those widths, sizes keep the same proportion of the screen.
 *
 * `null` (cupWidth, headlineSize) = keep the original fluid CSS sizes from app/globals.css.
 */

export type HeroLook = {
  /** cup box width — px on desktop, vw on phone/tablet (height follows the 1 : 1.45 ratio) */
  cupWidth: number | null
  /** move the cup up (−) or down (+), in px */
  cupOffsetY: number
  /** headline size in vw */
  headlineSize: number | null
  /** move the headline up (−) or down (+), in px (only where it's drawn: the layout doesn't move) */
  headlineOffsetY: number
  /** headline line spacing (line-height) */
  headlineLineHeight: number
  /** blur of the blurriest floating bit, in px; the others scale with it */
  floaterBlur: number
  /** opacity of all floating bits */
  floaterOpacity: number
  // StayCup props — chosen once when the page loads
  coffeeBrightness: number
  exposure: number
  iceReaction: number
  tiltStrength: number
  autoReturn: boolean
}
export type DesktopLook = HeroLook & {
  /** the browser width (px) these values were tuned at */
  screenWidth: number
}
export type HeroTuning = { phone: HeroLook; tablet: HeroLook; laptop: DesktopLook; bigScreen: DesktopLook }
export type Band = keyof HeroTuning
export type CupLook = Pick<HeroLook, "coffeeBrightness" | "exposure" | "iceReaction" | "tiltStrength" | "autoReturn">

export const heroTuningDefaults: HeroTuning = {
  phone: {
    cupWidth: null,
    cupOffsetY: 0,
    headlineSize: null,
    headlineOffsetY: 0,
    headlineLineHeight: 0.88,
    floaterBlur: 14,
    floaterOpacity: 1,
    coffeeBrightness: 1.25,
    exposure: 1.15,
    iceReaction: 1.4,
    tiltStrength: 0.7,
    autoReturn: true,
  },
  tablet: {
    cupWidth: null,
    cupOffsetY: 0,
    headlineSize: null,
    headlineOffsetY: 0,
    headlineLineHeight: 0.88,
    floaterBlur: 14,
    floaterOpacity: 1,
    coffeeBrightness: 1.25,
    exposure: 1.15,
    iceReaction: 1.4,
    tiltStrength: 0.7,
    autoReturn: true,
  },
  laptop: {
    screenWidth: 1440,
    cupWidth: 302,
    cupOffsetY: 27,
    headlineSize: 9.3,
    headlineOffsetY: 0,
    headlineLineHeight: 1.03,
    floaterBlur: 20,
    floaterOpacity: 1,
    coffeeBrightness: 1.15,
    exposure: 1.15,
    iceReaction: 1.4,
    tiltStrength: 0.7,
    autoReturn: true,
  },
  bigScreen: {
    screenWidth: 2560, // assumed for the 27″ screen — the panel shows the real width
    cupWidth: 523,
    cupOffsetY: 26,
    headlineSize: 8.8,
    headlineOffsetY: 0,
    headlineLineHeight: 1,
    floaterBlur: 20,
    floaterOpacity: 1,
    coffeeBrightness: 0.95,
    exposure: 1.2,
    iceReaction: 0.8,
    tiltStrength: 0.7,
    autoReturn: true,
  },
}

const PHONE_MAX = 767.98
const TABLET_MAX = 1023.98
const r4 = (v: number) => Math.round(v * 10000) / 10000

/** which set of values applies at this browser width (desktop: the nearer of laptop / bigScreen) */
export function bandAt(t: HeroTuning, width: number): Band {
  if (width < 768) return "phone"
  if (width < 1024) return "tablet"
  return width < (t.laptop.screenWidth + t.bigScreen.screenWidth) / 2 ? "laptop" : "bigScreen"
}

type Vars = Record<string, string | number | null>
const block = (media: string, vars: Vars) => {
  const body = Object.entries(vars)
    .filter(([, v]) => v != null)
    .map(([k, v]) => `--hero-${k}:${v}`)
    .join(";")
  return body ? `@media ${media}{.hero{${body}}}` : ""
}

/** phone / tablet: everything flat, sizes in vw */
const flat = (l: HeroLook): Vars => ({
  "cup-w": l.cupWidth == null ? null : `${l.cupWidth}vw`,
  "cup-y": `${l.cupOffsetY}px`,
  "title-size": l.headlineSize == null ? null : `${l.headlineSize}vw`,
  "title-y": `${l.headlineOffsetY}px`,
  "title-lh": l.headlineLineHeight,
  "floater-blur": `${l.floaterBlur}px`,
  "floater-opacity": l.floaterOpacity,
})

/** desktop at a fixed proportion of the screen (below laptop / above bigScreen width) */
const scaled = (l: DesktopLook): Vars => ({
  ...flat(l),
  "cup-w": l.cupWidth == null ? null : `${r4((l.cupWidth / l.screenWidth) * 100)}vw`,
})

/**
 * The CSS that applies a full set of values: custom properties on .hero per screen size,
 * read by the hero rules in app/globals.css. Used by Hero.tsx (production) and by the dev panel (live).
 */
export function heroTuningCss(t: HeroTuning): string {
  const L = t.laptop
  const B = t.bigScreen
  const a = Math.max(1024, L.screenWidth)
  const b = B.screenWidth
  const out = [
    block(`(max-width:${PHONE_MAX}px)`, flat(t.phone)),
    block(`(min-width:768px) and (max-width:${TABLET_MAX}px)`, flat(t.tablet)),
  ]

  if (b - a < 50) {
    // the two desktop sets were tuned at (almost) the same width: just use laptop
    out.push(block("(min-width:1024px)", scaled(L)))
    return out.join("")
  }

  // a value that moves in a straight line from x1 (at width a) to x2 (at width b)
  const lin = (x1: number, x2: number) => `calc(${r4(x1)}px + ${r4(x2 - x1)} * (100vw - ${a}px) / ${b - a})`
  const hl = L.headlineSize == null ? null : (L.headlineSize * a) / 100 // headline px at width a
  const hb = B.headlineSize == null ? null : (B.headlineSize * b) / 100
  const sizes = hl != null && hb != null

  if (a > 1024) out.push(block(`(min-width:1024px) and (max-width:${a - 0.02}px)`, scaled(L)))
  out.push(
    block(`(min-width:${a}px) and (max-width:${b - 0.02}px)`, {
      "cup-w": L.cupWidth == null || B.cupWidth == null ? null : lin(L.cupWidth, B.cupWidth),
      "cup-y": lin(L.cupOffsetY, B.cupOffsetY),
      "title-size": sizes ? lin(hl, hb) : null,
      "title-y": lin(L.headlineOffsetY, B.headlineOffsetY),
      // line spacing as px (unitless numbers can't blend with screen width in CSS)
      "title-lh": sizes ? lin(L.headlineLineHeight * hl, B.headlineLineHeight * hb) : L.headlineLineHeight,
      "floater-blur": lin(L.floaterBlur, B.floaterBlur),
      "floater-opacity": L.floaterOpacity,
    }),
  )
  // things that can't blend switch halfway
  const mid = Math.round((a + b) / 2)
  out.push(
    block(`(min-width:${mid}px)`, {
      "floater-opacity": B.floaterOpacity,
      "title-lh": sizes ? null : B.headlineLineHeight,
    }),
  )
  out.push(block(`(min-width:${b}px)`, scaled(B)))
  return out.join("")
}

const pickCup = (l: HeroLook): CupLook => ({
  coffeeBrightness: l.coffeeBrightness,
  exposure: l.exposure,
  iceReaction: l.iceReaction,
  tiltStrength: l.tiltStrength,
  autoReturn: l.autoReturn,
})

/** the cup's look at this browser width (desktop blends laptop → bigScreen, like the CSS) */
export function heroCupLook(t: HeroTuning, width: number): CupLook {
  if (width < 768) return pickCup(t.phone)
  if (width < 1024) return pickCup(t.tablet)
  const L = t.laptop
  const B = t.bigScreen
  const span = B.screenWidth - L.screenWidth
  const f = span < 50 ? 0 : Math.min(1, Math.max(0, (width - L.screenWidth) / span))
  const mix = (x: number, y: number) => Math.round((x + (y - x) * f) * 100) / 100
  return {
    coffeeBrightness: mix(L.coffeeBrightness, B.coffeeBrightness),
    exposure: mix(L.exposure, B.exposure),
    iceReaction: mix(L.iceReaction, B.iceReaction),
    tiltStrength: mix(L.tiltStrength, B.tiltStrength),
    autoReturn: f < 0.5 ? L.autoReturn : B.autoReturn,
  }
}
