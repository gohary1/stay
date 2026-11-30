/**
 * The hand-drawn stay. house at the seam between the dark "why stay" band and the signatures section:
 * all its numbers in one place. The house (lib/house-strokes.json) draws itself stroke by stroke as you
 * scroll down, un-draws as you scroll back up, and its windows and door glow once it's finished.
 * The same engine also runs the giant seam word and the two text reveals around it.
 *
 * Dev: tune live with /?tune=line (components/home/dev/house-drawing-tune.tsx). Its "copy values"
 * button gives back JSON with exactly this shape, so it can be pasted straight in here.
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

export const houseDefaults: HouseTuning = {
  houseScale: 0.24,
  houseMax: 760,
  houseX: 0.75,
  hang: 0.35,
  houseThick: 0.95,
  houseOpacity: 1,
  glow: true,

  houseStart: 0.9,
  houseEnd: 0.5,
  follow: 22,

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
