/**
 * "the full stop finds its home": all the numbers for the scroll-drawn line, in one place.
 * The period of "stay a little longer." becomes a pen: it draws a line down through the hero and the
 * "why stay" band, then draws the hand-drawn stay. house (lib/house-strokes.json) at the seam with the
 * signatures section, and settles on the door as the knob.
 *
 * Dev: tune live with /?tune=line (components/home/dev/full-stop-line-tune.tsx). Its "copy values"
 * button gives back JSON with exactly this shape, routes included, so it can be pasted straight in here.
 * The drawing itself lives in full-stop-engine.ts.
 */

/** which section a route point belongs to: the hero, the dark "why stay" band, or the signatures section */
export type RouteSection = "hero" | "band" | "next"
/**
 * One turning point of the line.
 * x = share of the page width (0–1), y = share of THAT section's height (0 = its top, 1 = its bottom).
 */
export type RoutePoint = { s: RouteSection; x: number; y: number }

export type FullStopTuning = {
  /** the line's turning points from 768px wide */
  route: RoutePoint[]
  /** the same, for phones (under 768px) */
  phoneRoute: RoutePoint[]

  // the line
  /** line thickness, px */
  lineWidth: number
  /** line strength (opacity) */
  lineOpacity: number
  /** the dot's size (1 = radius of 30% of the period's width) */
  dotSize: number

  // the house
  /** house width, as a share of the page width (capped at houseMax px) */
  houseScale: number
  houseMax: number
  /** where the house's middle sits, as a share of the page width */
  houseX: number
  /** how much of the house hangs below the band's bottom edge (0–1) */
  hang: number
  /** house line thickness (× the traced thickness × 0.8 × scale) */
  houseThick: number
  /** house strength (opacity) */
  houseOpacity: number

  // timing
  /** share of the drawing drawn on load, before any scroll (0 = nothing) */
  introShare: number
  /** how long that load drawing takes, ms */
  introMs: number
  /** the drawing is finished when the signatures section's top is at this share of the screen height */
  finish: number
  /** how quickly the pen catches up with the scroll (higher = snappier) */
  follow: number
  /** the period's hops on load: start delay and length of one hop, ms (it hops twice) */
  hopDelay: number
  hopMs: number

  // the giant seam word (its text is in content/home.ts → whyStay.seamWord)
  /** size, as a share of the page width (capped at wordMax px) */
  wordSize: number
  wordMax: number
  /** letter spacing, px */
  wordSpacing: number
  /** strength (opacity), 0 = off */
  wordStrength: number
  /** moves the word down (+) or up (−) from the top of the band, px */
  wordShift: number
  /** "focus" entrance: starts when the word is at this share of the screen height … */
  wordStart: number
  /** … and is done here */
  wordEnd: number
  /** blur at the start of the entrance, px */
  wordBlur: number

  // text reveals
  /** the "why stay" sentence fills word by word: starts when it's at this share of the screen … */
  fillStart: number
  /** … and is complete here */
  fillEnd: number
  /** strength of the words not read yet */
  dim: number
  /** "the ones people come back for." builds letter by letter: starts at … */
  letterStart: number
  /** … and is complete at */
  letterEnd: number

  /** colour swap: burgundy over cream, cream over the dark band */
  swap: boolean
}

const route: RoutePoint[] = [
  { s: "hero", x: 0.896, y: 0.474 },
  { s: "hero", x: 0.885, y: 0.825 },
  { s: "hero", x: 0.576, y: 0.927 },
  { s: "hero", x: 0.219, y: 0.954 },
  { s: "band", x: 0.1, y: 0.501 },
  { s: "next", x: 0.223, y: 0.041 },
]

export const fullStopDefaults: FullStopTuning = {
  route,
  // phones: down the right edge past the sticker, under the buttons, down the band's left edge
  // (outside the text), then along the ground to the house. Tune with /?tune=line → "edit path" on a phone.
  phoneRoute: [
    { s: "hero", x: 0.955, y: 0.56 },
    { s: "hero", x: 0.965, y: 0.86 },
    { s: "hero", x: 0.7, y: 0.975 },
    { s: "hero", x: 0.2, y: 0.975 },
    { s: "band", x: 0.03, y: 0.3 },
    { s: "band", x: 0.03, y: 0.75 },
    { s: "band", x: 0.22, y: 0.975 },
  ],

  lineWidth: 2.5,
  lineOpacity: 0.95,
  dotSize: 1,

  houseScale: 0.24,
  houseMax: 760,
  houseX: 0.75,
  hang: 0.35,
  houseThick: 0.95,
  houseOpacity: 1,

  introShare: 0,
  introMs: 400,
  finish: 0.61,
  follow: 22,
  hopDelay: 700,
  hopMs: 900,

  wordSize: 0.26,
  wordMax: 300,
  wordSpacing: -4,
  wordStrength: 0.06,
  wordShift: 200,
  wordStart: 0.99,
  wordEnd: 0.45,
  wordBlur: 18,

  fillStart: 0.8,
  fillEnd: 0.45,
  dim: 0.11,
  letterStart: 0.57,
  letterEnd: 0.51,

  swap: true,
}

/** phones use phoneRoute (same breakpoint as the rest of the site) */
export const PHONE_MAX = 767.98
export const routeKeyAt = (width: number): "route" | "phoneRoute" => (width <= PHONE_MAX ? "phoneRoute" : "route")

// ---------------------------------------------------------------- geometry helpers (same as the reference)

export type Pt = [number, number]

/** a smooth curve through all the points (Catmull-Rom, as cubic Béziers) */
export function smooth(pts: Pt[]): string {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`
  }
  return d
}

/** straight segments through the points */
export const poly = (pts: Pt[]) => "M" + pts.map((p) => p.join(" ")).join("L")

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** order the house strokes like one pen: always continue with the stroke whose end is nearest to the pen */
export function penOrder(strokes: Pt[][], start: Pt): Pt[][] {
  const left = strokes.map((s) => s.slice())
  const out: Pt[][] = []
  let pen = start
  while (left.length) {
    let best = 0
    let rev = false
    let bd = Infinity
    left.forEach((s, i) => {
      const a = dist(pen, s[0])
      const b = dist(pen, s[s.length - 1])
      if (a < bd) {
        bd = a
        best = i
        rev = false
      }
      if (b < bd) {
        bd = b
        best = i
        rev = true
      }
    })
    const s = left.splice(best, 1)[0]
    if (rev) s.reverse()
    out.push(s)
    pen = s[s.length - 1]
  }
  return out
}
