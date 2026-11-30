/**
 * The hand-drawn stay. house at the seam between the dark "why stay" band and the signatures section:
 * all its numbers in one place. The house (lib/house-strokes.json) draws itself stroke by stroke as you
 * scroll down, un-draws as you scroll back up, and its windows and door glow once it's finished.
 * The same engine also runs the giant seam word and the two text reveals around it.
 *
 * Dev: tune live with /?tune=line (components/home/dev/house-drawing-tune.tsx); it edits the set for the
 * screen you're on. Its "copy values" button gives back that set as JSON, in exactly this shape.
 * The drawing itself lives in house-drawing-engine.ts.
 */

export type HouseTuning = {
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
  /** the window and door glows (and the knob) fade in when the drawing is finished */
  glow: boolean

  // timing (scroll-scrubbed: scrolling down draws, scrolling up un-draws)
  /** starts drawing when the top of the house reaches this share of the screen height … */
  houseStart: number
  /** … and is finished when the house's middle reaches this share */
  houseEnd: number
  /** how quickly the drawing catches up with the scroll (higher = snappier) */
  follow: number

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

/**
 * Three sets of values, one per kind of screen (same split as the hero, hero-tuning.ts):
 * phone under 768px, laptop from 768px (tablets use it too), desktop from 2000px
 * (the hero's halfway point between its 1440px laptop and 2560px big-screen sets).
 */
export type HouseSetName = "phone" | "laptop" | "desktop"
export const HOUSE_SETS: { name: HouseSetName; label: string }[] = [
  { name: "phone", label: "phone (under 768px)" },
  { name: "laptop", label: "laptop (768–1999px)" },
  { name: "desktop", label: "desktop (2000px and up)" },
]
export const houseSetAt = (width: number): HouseSetName => (width < 768 ? "phone" : width < 2000 ? "laptop" : "desktop")

// the giant word, the text reveals and the switches: the same on every screen unless noted
const shared = {
  houseMax: 760,
  houseOpacity: 1,
  glow: true,
  houseEnd: 0.52,
  follow: 22,
  wordMax: 300,
  wordStart: 1.1,
  wordEnd: 0.45,
  wordBlur: 18,
  fillStart: 1,
  fillEnd: 0.32,
  dim: 0.14,
  letterStart: 0.62,
  letterEnd: 0.51,
  swap: true,
}

export const houseSets: Record<HouseSetName, HouseTuning> = {
  phone: {
    ...shared,
    houseScale: 0.43,
    houseX: 0.77,
    hang: 0.35,
    houseThick: 0.8,
    houseStart: 1.01,
    wordSize: 0.26,
    wordSpacing: 2,
    wordStrength: 0.13,
    wordShift: 192,
  },
  laptop: {
    ...shared,
    houseScale: 0.23,
    houseX: 0.81,
    hang: 0.4,
    houseThick: 0.8,
    houseStart: 1.01,
    wordSize: 0.24,
    wordSpacing: 20,
    wordStrength: 0.07,
    wordShift: 228,
  },
  desktop: {
    ...shared,
    houseScale: 0.19,
    houseX: 0.81,
    hang: 0.15,
    houseThick: 0.85,
    houseStart: 0.73,
    wordSize: 0.26,
    wordSpacing: 20,
    wordStrength: 0.07,
    wordShift: 228,
  },
}

// ---------------------------------------------------------------- geometry helpers

export type Pt = [number, number]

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
